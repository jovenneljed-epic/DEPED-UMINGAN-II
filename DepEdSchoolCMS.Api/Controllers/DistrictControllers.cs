using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DepEdSchoolCMS.Api.Data;
using DepEdSchoolCMS.Api.Models;
using DepEdSchoolCMS.Api.Security;

namespace DepEdSchoolCMS.Api.Controllers;

public record LoginRequest(string Email, string Password, string? ExpectedSchoolId = null);
public record UpdateStaffPasswordRequest(string Password);

internal static class PersonnelAccountHelper
{
    public static string ResolveEmail(SchoolPersonnel p)
    {
        if (!string.IsNullOrWhiteSpace(p.EmailAddress))
            return p.EmailAddress.Trim().ToLower();

        var raw = string.IsNullOrWhiteSpace(p.EmployeeNumber) ? p.FullName : p.EmployeeNumber;
        var slug = new string((raw ?? $"staff{p.Id}").Where(char.IsLetterOrDigit).ToArray()).ToLower();
        if (string.IsNullOrWhiteSpace(slug)) slug = $"staff{p.Id}";
        var resolved = $"{slug}.{p.SchoolId}@deped.gov.ph";
        p.EmailAddress = resolved;
        return resolved;
    }

    public static async Task<DepEdUser> SyncUserAsync(SchoolCmsDbContext db, SchoolPersonnel p, string? customPassword = null)
    {
        var email = ResolveEmail(p);
        var existing = await db.Users.FirstOrDefaultAsync(u =>
            u.SchoolId == p.SchoolId && u.Email.ToLower() == email);

        if (existing is not null)
        {
            if (!string.IsNullOrWhiteSpace(p.FullName)) existing.Name = p.FullName;
            if (!string.IsNullOrWhiteSpace(customPassword)) existing.Password = customPassword;
            existing.IsVerified = true;
            return existing;
        }

        var created = new DepEdUser
        {
            Email = email,
            Password = !string.IsNullOrWhiteSpace(customPassword) ? customPassword : $"deped{p.SchoolId}",
            Role = "School Personnel",
            SchoolId = p.SchoolId,
            Name = p.FullName,
            IsVerified = true
        };
        db.Users.Add(created);
        return created;
    }
}

[ApiController]
[Route("api/auth")]
public class AuthController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult> Login([FromBody] LoginRequest req)
    {
        var cleanId = (req.Email ?? "").Trim().ToLower();
        var password = req.Password ?? "";
        var expectedSid = req.ExpectedSchoolId?.Trim();

        if (string.IsNullOrWhiteSpace(cleanId) || string.IsNullOrWhiteSpace(password))
        {
            return Unauthorized(new { message = "Email / Employee Number and password are required." });
        }

        DepEdUser? matchedUser = null;
        SchoolPersonnel? matchedPersonnel = null;

        if (!string.IsNullOrWhiteSpace(expectedSid))
        {
            // Strict single-school login scope: only look inside ExpectedSchoolId
            matchedPersonnel = await db.Personnel.FirstOrDefaultAsync(p =>
                p.SchoolId == expectedSid &&
                ((p.EmailAddress ?? "").ToLower() == cleanId ||
                 (!string.IsNullOrWhiteSpace(p.EmployeeNumber) && p.EmployeeNumber.ToLower() == cleanId)));

            if (matchedPersonnel is not null)
            {
                var pEmail = PersonnelAccountHelper.ResolveEmail(matchedPersonnel);
                var pUser = await db.Users.FirstOrDefaultAsync(u =>
                    u.SchoolId == expectedSid && u.Email.ToLower() == pEmail);

                var expectedPwd = pUser?.Password ?? $"deped{expectedSid}";
                if (expectedPwd == password)
                {
                    matchedUser = pUser ?? await PersonnelAccountHelper.SyncUserAsync(db, matchedPersonnel);
                    if (db.ChangeTracker.HasChanges()) await db.SaveChangesAsync();
                }
            }

            if (matchedUser is null)
            {
                matchedUser = await db.Users.FirstOrDefaultAsync(u =>
                    u.SchoolId == expectedSid &&
                    u.Email.ToLower() == cleanId &&
                    u.Password == password);
            }

            if (matchedUser is null)
            {
                var belongsElsewhere =
                    await db.Users.AnyAsync(u => u.Email.ToLower() == cleanId && u.SchoolId != expectedSid) ||
                    await db.Personnel.AnyAsync(p => p.SchoolId != expectedSid &&
                        ((p.EmailAddress ?? "").ToLower() == cleanId ||
                         (!string.IsNullOrWhiteSpace(p.EmployeeNumber) && p.EmployeeNumber.ToLower() == cleanId)));

                if (belongsElsewhere)
                {
                    return StatusCode(StatusCodes.Status403Forbidden, new
                    {
                        message = $"Access denied: These credentials belong to another school or administrator account and cannot sign into School ID {expectedSid}."
                    });
                }

                return Unauthorized(new { message = $"Invalid credentials for School ID {expectedSid}." });
            }
        }
        else
        {
            // Main login: matches DepEdUser email or unique Personnel EmployeeNumber
            matchedUser = await db.Users.FirstOrDefaultAsync(u =>
                u.Email.ToLower() == cleanId && u.Password == password);

            if (matchedUser is null)
            {
                matchedPersonnel = await db.Personnel.FirstOrDefaultAsync(p =>
                    !string.IsNullOrWhiteSpace(p.EmployeeNumber) && p.EmployeeNumber.ToLower() == cleanId);

                if (matchedPersonnel is not null)
                {
                    var pEmail = PersonnelAccountHelper.ResolveEmail(matchedPersonnel);
                    var pUser = await db.Users.FirstOrDefaultAsync(u =>
                        u.SchoolId == matchedPersonnel.SchoolId && u.Email.ToLower() == pEmail);

                    var expectedPwd = pUser?.Password ?? $"deped{matchedPersonnel.SchoolId}";
                    if (expectedPwd == password)
                    {
                        matchedUser = pUser ?? await PersonnelAccountHelper.SyncUserAsync(db, matchedPersonnel);
                        if (db.ChangeTracker.HasChanges()) await db.SaveChangesAsync();
                    }
                }
            }
            else if (!string.IsNullOrWhiteSpace(matchedUser.SchoolId))
            {
                matchedPersonnel = await db.Personnel.FirstOrDefaultAsync(p =>
                    p.SchoolId == matchedUser.SchoolId &&
                    (p.EmailAddress ?? "").ToLower() == matchedUser.Email.ToLower());
            }

            if (matchedUser is null)
            {
                return Unauthorized(new { message = "Invalid administrator or school credentials." });
            }
        }

        var token = SessionAuth.CreateToken(matchedUser);
        return Ok(new
        {
            token,
            id = matchedUser.Id,
            email = matchedUser.Email,
            role = matchedUser.Role,
            schoolId = matchedUser.SchoolId ?? "",
            name = matchedUser.Name,
            position = matchedPersonnel?.Position ?? matchedUser.Role,
            employeeNumber = matchedPersonnel?.EmployeeNumber ?? "",
            isVerified = matchedUser.IsVerified
        });
    }

    [HttpGet("me")]
    public IActionResult Me()
    {
        if (!SessionAuth.TryAuthenticate(Request, out var user) || user is null)
            return Unauthorized(new { message = "Session expired or invalid." });

        return Ok(new
        {
            id = user.Id,
            email = user.Email,
            role = user.Role,
            schoolId = user.SchoolId,
            name = user.Name,
            isVerified = true
        });
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } authErr) return authErr;
        var users = await db.Users
            .Select(u => new { u.Id, u.Email, u.Role, u.SchoolId, u.Name, u.IsVerified })
            .ToListAsync();
        return Ok(users);
    }
}

[ApiController]
[Route("api/schools")]
public class SchoolsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<DistrictSchool>> GetAll() => await db.DistrictSchools.ToListAsync();

    [HttpGet("{schoolId}")]
    public async Task<ActionResult<DistrictSchool>> GetById(string schoolId)
    {
        var school = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
        return school is not null ? school : NotFound();
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] DistrictSchool school)
    {
        if (SessionAuth.EnsureSchoolOwnerOrAdmin(Request, school.SchoolId, out var user) is { } authErr)
            return authErr;

        var isAdmin = SessionAuth.IsSystemAdminRole(user?.Role);
        var existing = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == school.SchoolId);

        if (existing is not null)
        {
            school.Id = existing.Id;
            school.SchoolId = existing.SchoolId;
            db.Entry(existing).CurrentValues.SetValues(school);
            if (isAdmin) await UpsertSchoolAccountAsync(existing.SchoolId, school.Principal, school.LoginEmail, school.LoginPassword);
            await db.SaveChangesAsync();
            return Ok(existing);
        }

        if (!isAdmin)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only the District Superintendent / System Administrator can register new schools." });
        }

        db.DistrictSchools.Add(school);
        await UpsertSchoolAccountAsync(school.SchoolId, school.Principal, school.LoginEmail, school.LoginPassword);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { schoolId = school.SchoolId }, school);
    }

    [HttpPut("{schoolId}")]
    public async Task<IActionResult> Update(string schoolId, [FromBody] DistrictSchool input)
    {
        if (SessionAuth.EnsureSchoolOwnerOrAdmin(Request, schoolId, out var user) is { } authErr)
            return authErr;

        var school = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
        if (school is null) return NotFound();

        input.Id = school.Id;
        input.SchoolId = schoolId;
        db.Entry(school).CurrentValues.SetValues(input);

        if (SessionAuth.IsSystemAdminRole(user?.Role))
        {
            await UpsertSchoolAccountAsync(schoolId, input.Principal, input.LoginEmail, input.LoginPassword);
        }

        await db.SaveChangesAsync();
        return Ok(school);
    }

    [HttpDelete("{schoolId}")]
    public async Task<IActionResult> Delete(string schoolId)
    {
        if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } authErr) return authErr;

        var school = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
        if (school is null) return NotFound();

        db.DistrictSchools.Remove(school);

        var users = await db.Users.Where(u => u.SchoolId == schoolId).ToListAsync();
        if (users.Count > 0) db.Users.RemoveRange(users);

        await db.SaveChangesAsync();
        return NoContent();
    }

    private async Task UpsertSchoolAccountAsync(string schoolId, string? principalName, string? loginEmail, string? loginPassword)
    {
        var cleanEmail = (loginEmail ?? "").Trim().ToLower();
        if (string.IsNullOrWhiteSpace(cleanEmail) || string.IsNullOrWhiteSpace(loginPassword)) return;

        var existingUser = await db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == cleanEmail || u.SchoolId == schoolId);
        if (existingUser is not null)
        {
            existingUser.Email = cleanEmail;
            existingUser.Password = loginPassword;
            existingUser.SchoolId = schoolId;
            existingUser.Role = "School Head";
            if (!string.IsNullOrWhiteSpace(principalName)) existingUser.Name = principalName;
            existingUser.IsVerified = true;
        }
        else
        {
            db.Users.Add(new DepEdUser
            {
                Email = cleanEmail,
                Password = loginPassword,
                Role = "School Head",
                SchoolId = schoolId,
                Name = principalName ?? $"School Head ({schoolId})",
                IsVerified = true
            });
        }
    }

    [HttpGet("{schoolId}/personnel")]
    public async Task<IEnumerable<SchoolPersonnel>> GetPersonnel(string schoolId, [FromQuery] string? department, [FromQuery] string? type)
    {
        var q = db.Personnel.Where(p => p.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(department)) q = q.Where(p => p.Department == department);
        if (!string.IsNullOrEmpty(type)) q = q.Where(p => p.PersonnelType == type);
        return await q.ToListAsync();
    }

    [HttpPost("{schoolId}/personnel")]
    public async Task<IActionResult> AddPersonnel(string schoolId, [FromBody] SchoolPersonnel p)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        p.Id = 0;
        p.SchoolId = schoolId;
        PersonnelAccountHelper.ResolveEmail(p);
        db.Personnel.Add(p);
        await db.SaveChangesAsync();
        await PersonnelAccountHelper.SyncUserAsync(db, p, p.LoginPassword);
        await db.SaveChangesAsync();
        return Ok(p);
    }

    [HttpGet("{schoolId}/staff-accounts")]
    public async Task<IActionResult> GetStaffAccounts(string schoolId)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        var staff = await db.Personnel.Where(p => p.SchoolId == schoolId).OrderBy(p => p.FullName).ToListAsync();
        var users = await db.Users.Where(u => u.SchoolId == schoolId).ToListAsync();

        var result = staff.Select(p =>
        {
            var loginEmail = PersonnelAccountHelper.ResolveEmail(p);
            var matchedUser = users.FirstOrDefault(u => u.Email.Equals(loginEmail, StringComparison.OrdinalIgnoreCase));
            var defaultPwd = $"deped{schoolId}";
            return new
            {
                personnelId = p.Id,
                schoolId = p.SchoolId,
                fullName = p.FullName,
                employeeNumber = p.EmployeeNumber,
                position = p.Position,
                department = p.Department,
                loginEmail,
                defaultPassword = defaultPwd,
                hasCustomPassword = matchedUser is not null && matchedUser.Password != defaultPwd
            };
        });
        return Ok(result);
    }

    [HttpPut("{schoolId}/staff-accounts/{personnelId:int}/password")]
    public async Task<IActionResult> UpdateStaffPassword(string schoolId, int personnelId, [FromBody] UpdateStaffPasswordRequest req)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Trim().Length < 4)
        {
            return BadRequest(new { message = "Password must be at least 4 characters long." });
        }

        var staff = await db.Personnel.FirstOrDefaultAsync(p => p.Id == personnelId && p.SchoolId == schoolId);
        if (staff is null) return NotFound(new { message = "Personnel not found in this school." });

        var synced = await PersonnelAccountHelper.SyncUserAsync(db, staff, req.Password.Trim());
        await db.SaveChangesAsync();
        return Ok(new { message = $"Login password updated for {staff.FullName}.", loginEmail = synced.Email });
    }

    [HttpGet("{schoolId}/learners")]
    public async Task<IEnumerable<SchoolLearner>> GetLearners(string schoolId, [FromQuery] string? grade, [FromQuery] string? section, [FromQuery] string? search)
    {
        var q = db.Learners.Where(l => l.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(grade)) q = q.Where(l => l.GradeLevel == grade);
        if (!string.IsNullOrEmpty(section)) q = q.Where(l => l.Section == section);
        if (!string.IsNullOrEmpty(search))
        {
            var s = search.ToLower();
            q = q.Where(l => l.FullName.ToLower().Contains(s) || l.LRN.Contains(s) || l.Adviser.ToLower().Contains(s));
        }
        return await q.OrderBy(l => l.GradeLevel).ThenBy(l => l.LastName).ToListAsync();
    }

    [HttpPost("{schoolId}/learners")]
    public async Task<IActionResult> AddLearner(string schoolId, [FromBody] SchoolLearner l)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        l.Id = 0;
        l.SchoolId = schoolId;
        db.Learners.Add(l);
        await db.SaveChangesAsync();
        return Ok(l);
    }

    [HttpGet("{schoolId}/sections")]
    public async Task<IEnumerable<SchoolClassSection>> GetSections(string schoolId, [FromQuery] string? schoolYear)
    {
        var q = db.ClassSections.Where(s => s.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(schoolYear)) q = q.Where(s => s.SchoolYear == schoolYear);
        return await q.ToListAsync();
    }

    [HttpPost("{schoolId}/sections")]
    public async Task<IActionResult> AddSection(string schoolId, [FromBody] SchoolClassSection s)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        s.Id = 0;
        s.SchoolId = schoolId;
        db.ClassSections.Add(s);
        await db.SaveChangesAsync();
        return Ok(s);
    }

    [HttpGet("{schoolId}/inventory")]
    public async Task<IEnumerable<SchoolInventoryItem>> GetInventory(string schoolId, [FromQuery] string? category, [FromQuery] string? condition)
    {
        var q = db.InventoryItems.Where(i => i.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(category)) q = q.Where(i => i.Category == category);
        if (!string.IsNullOrEmpty(condition)) q = q.Where(i => i.Condition == condition);
        return await q.ToListAsync();
    }

    [HttpPost("{schoolId}/inventory")]
    public async Task<IActionResult> AddInventory(string schoolId, [FromBody] SchoolInventoryItem item)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        item.Id = 0;
        item.SchoolId = schoolId;
        db.InventoryItems.Add(item);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpGet("{schoolId}/mooe")]
    public async Task<IEnumerable<SchoolMooeDisbursal>> GetMooe(string schoolId)
    {
        return await db.MooeDisbursals.Where(m => m.SchoolId == schoolId).OrderByDescending(m => m.DisbursementDate).ToListAsync();
    }

    [HttpPost("{schoolId}/mooe")]
    public async Task<IActionResult> AddMooe(string schoolId, [FromBody] SchoolMooeDisbursal m)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        m.Id = 0;
        m.SchoolId = schoolId;
        db.MooeDisbursals.Add(m);
        await db.SaveChangesAsync();
        return Ok(m);
    }

    [HttpGet("{schoolId}/health")]
    public async Task<IEnumerable<SchoolHealthRecord>> GetHealth(string schoolId)
    {
        return await db.HealthRecords.Where(h => h.SchoolId == schoolId).ToListAsync();
    }

    [HttpPost("{schoolId}/health")]
    public async Task<IActionResult> AddHealth(string schoolId, [FromBody] SchoolHealthRecord h)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        h.Id = 0;
        h.SchoolId = schoolId;
        db.HealthRecords.Add(h);
        await db.SaveChangesAsync();
        return Ok(h);
    }

    [HttpGet("{schoolId}/enrollment-trends")]
    public async Task<IEnumerable<SchoolEnrollmentTrend>> GetEnrollmentTrends(string schoolId)
    {
        return await db.EnrollmentTrends.Where(t => t.SchoolId == schoolId).ToListAsync();
    }

    [HttpPost("{schoolId}/enrollment-trends")]
    public async Task<IActionResult> AddEnrollmentTrend(string schoolId, [FromBody] SchoolEnrollmentTrend t)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        t.Id = 0;
        t.SchoolId = schoolId;
        db.EnrollmentTrends.Add(t);
        await db.SaveChangesAsync();
        return Ok(t);
    }

    [HttpGet("{schoolId}/movements")]
    public async Task<IEnumerable<SchoolPersonnelMovement>> GetMovements(string schoolId)
    {
        return await db.PersonnelMovements.Where(m => m.SchoolId == schoolId).ToListAsync();
    }

    [HttpPost("{schoolId}/movements")]
    public async Task<IActionResult> AddMovement(string schoolId, [FromBody] SchoolPersonnelMovement m)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        m.Id = 0;
        m.SchoolId = schoolId;
        db.PersonnelMovements.Add(m);
        await db.SaveChangesAsync();
        return Ok(m);
    }

    [HttpGet("{schoolId}/files")]
    public async Task<IEnumerable<SchoolFileItem>> GetFiles(string schoolId, [FromQuery] string? category, [FromQuery] string? schoolYear)
    {
        var q = db.SchoolFiles.Where(f => f.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(category) && category != "ALL")
        {
            q = q.Where(f => f.Category == category);
        }
        if (!string.IsNullOrEmpty(schoolYear) && schoolYear != "ALL")
        {
            q = q.Where(f => f.SchoolYear == schoolYear);
        }
        return await q.OrderByDescending(f => f.ActivityDate).ThenByDescending(f => f.CreatedAt).ToListAsync();
    }

    [HttpGet("{schoolId}/service-records")]
    public async Task<ActionResult<IEnumerable<SchoolServiceRecord>>> GetServiceRecords(string schoolId)
    {
        var records = await db.ServiceRecords
            .Where(r => r.SchoolId == schoolId)
            .OrderBy(r => r.EmployeeName)
            .ToListAsync();
        var entries = await db.ServiceRecordEntries
            .Where(e => e.SchoolId == schoolId)
            .OrderBy(e => e.SortOrder)
            .ThenBy(e => e.Id)
            .ToListAsync();
        var byRecord = entries.GroupBy(e => e.ServiceRecordId).ToDictionary(g => g.Key, g => g.ToList());
        foreach (var rec in records)
        {
            rec.Entries = byRecord.TryGetValue(rec.Id, out var list) ? list : new List<ServiceRecordEntry>();
        }
        return Ok(records);
    }

    [HttpPost("{schoolId}/service-records")]
    public async Task<IActionResult> AddServiceRecord(string schoolId, [FromBody] SchoolServiceRecord rec)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        var initialEntries = rec.Entries ?? new List<ServiceRecordEntry>();
        rec.Id = 0;
        rec.SchoolId = schoolId;
        rec.UpdatedAt = DateTime.UtcNow;
        db.ServiceRecords.Add(rec);
        await db.SaveChangesAsync();

        int sortOrder = 1;
        foreach (var entry in initialEntries)
        {
            entry.Id = 0;
            entry.ServiceRecordId = rec.Id;
            entry.SchoolId = schoolId;
            entry.SortOrder = entry.SortOrder > 0 ? entry.SortOrder : sortOrder;
            sortOrder++;
            db.ServiceRecordEntries.Add(entry);
        }
        await db.SaveChangesAsync();

        rec.Entries = await db.ServiceRecordEntries
            .Where(e => e.ServiceRecordId == rec.Id)
            .OrderBy(e => e.SortOrder)
            .ThenBy(e => e.Id)
            .ToListAsync();
        return Ok(rec);
    }

    [HttpGet("{schoolId}/leave-balances")]
    public async Task<ActionResult<IEnumerable<SchoolLeaveBalance>>> GetLeaveBalances(string schoolId)
    {
        return await db.LeaveBalances
            .Where(b => b.SchoolId == schoolId)
            .OrderBy(b => b.EmployeeName)
            .ToListAsync();
    }

    [HttpPost("{schoolId}/leave-balances")]
    public async Task<IActionResult> UpsertLeaveBalance(string schoolId, [FromBody] SchoolLeaveBalance input)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        var empKey = (input.EmployeeKey ?? input.EmployeeName ?? "").Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(empKey)) return BadRequest(new { message = "Employee Name / Key is required." });

        var existing = input.Id > 0
            ? await db.LeaveBalances.FirstOrDefaultAsync(b => b.Id == input.Id && b.SchoolId == schoolId)
            : await db.LeaveBalances.FirstOrDefaultAsync(b => b.SchoolId == schoolId && b.EmployeeKey.ToUpper() == empKey);

        if (existing is not null)
        {
            input.Id = existing.Id;
            input.SchoolId = schoolId;
            input.EmployeeKey = empKey;
            if (string.IsNullOrWhiteSpace(input.EmployeeName)) input.EmployeeName = empKey;
            input.UpdatedAt = DateTime.UtcNow;
            db.Entry(existing).CurrentValues.SetValues(input);
            await db.SaveChangesAsync();
            return Ok(existing);
        }

        input.Id = 0;
        input.SchoolId = schoolId;
        input.EmployeeKey = empKey;
        if (string.IsNullOrWhiteSpace(input.EmployeeName)) input.EmployeeName = empKey;
        input.UpdatedAt = DateTime.UtcNow;
        db.LeaveBalances.Add(input);
        await db.SaveChangesAsync();
        return Ok(input);
    }

    [HttpPost("{schoolId}/leave-balances/accrue-monthly")]
    public async Task<IActionResult> AccrueMonthlyCredits(string schoolId, [FromQuery] string? month)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        var targetMonth = string.IsNullOrWhiteSpace(month) ? DateTime.UtcNow.ToString("yyyy-MM") : month.Trim();
        var todayStr = DateTime.UtcNow.ToString("yyyy-MM-dd");

        var balances = await db.LeaveBalances
            .Where(b => b.SchoolId == schoolId && b.PersonnelGroup == "Non-Teaching")
            .ToListAsync();

        int updated = 0;
        foreach (var bal in balances)
        {
            if (string.Equals(bal.LastAccrualMonth, targetMonth, StringComparison.OrdinalIgnoreCase)) continue;
            bal.VlEarned += 1.25m;
            bal.SlEarned += 1.25m;
            bal.LastAccrualMonth = targetMonth;
            bal.AsOfDate = todayStr;
            bal.UpdatedAt = DateTime.UtcNow;
            updated++;
        }
        if (updated > 0) await db.SaveChangesAsync();
        return Ok(new { accruedCount = updated, targetMonth, balances = await db.LeaveBalances.Where(b => b.SchoolId == schoolId).OrderBy(b => b.EmployeeName).ToListAsync() });
    }

    [HttpGet("{schoolId}/leave-applications")]
    public async Task<ActionResult<IEnumerable<SchoolLeaveApplication>>> GetLeaveApplications(string schoolId)
    {
        return await db.LeaveApplications
            .Where(a => a.SchoolId == schoolId)
            .OrderByDescending(a => a.DateOfFiling)
            .ThenByDescending(a => a.Id)
            .ToListAsync();
    }

    [HttpPost("{schoolId}/leave-applications")]
    public async Task<IActionResult> AddLeaveApplication(string schoolId, [FromBody] SchoolLeaveApplication input)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        input.Id = 0;
        input.SchoolId = schoolId;
        if (string.IsNullOrWhiteSpace(input.EmployeeKey))
        {
            var mi = string.IsNullOrWhiteSpace(input.MiddleName) ? "" : $" {input.MiddleName.Trim()}";
            input.EmployeeKey = $"{input.LastName.Trim()}, {input.FirstName.Trim()}{mi}".Trim().ToUpperInvariant();
        }
        else
        {
            input.EmployeeKey = input.EmployeeKey.Trim().ToUpperInvariant();
        }
        input.CreatedAt = DateTime.UtcNow;
        input.UpdatedAt = DateTime.UtcNow;
        db.LeaveApplications.Add(input);
        await db.SaveChangesAsync();
        return Ok(input);
    }

    [HttpPost("{schoolId}/files")]
    public async Task<IActionResult> AddFile(string schoolId, [FromBody] SchoolFileItem f)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, schoolId, out _) is { } authErr) return authErr;
        f.Id = 0;
        f.SchoolId = schoolId;
        f.CreatedAt = DateTime.UtcNow;
        db.SchoolFiles.Add(f);
        await db.SaveChangesAsync();
        return Ok(f);
    }
}

[ApiController]
[Route("api/school-files")]
public class SchoolFilesController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<SchoolFileItem>> GetAll([FromQuery] string? category)
    {
        var q = db.SchoolFiles.AsQueryable();
        if (!string.IsNullOrEmpty(category) && category != "ALL")
        {
            q = q.Where(f => f.Category == category);
        }
        return await q.OrderByDescending(f => f.ActivityDate).ThenByDescending(f => f.CreatedAt).ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SchoolFileItem>> GetById(int id)
    {
        var item = await db.SchoolFiles.FindAsync(id);
        return item is not null ? item : NotFound();
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolFileItem input)
    {
        var item = await db.SchoolFiles.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = item.SchoolId;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.SchoolFiles.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        db.SchoolFiles.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/learners")]
public class LearnersController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SchoolLearner>> GetById(int id)
    {
        var item = await db.Learners.FindAsync(id);
        return item is not null ? item : NotFound();
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolLearner input)
    {
        var item = await db.Learners.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = item.SchoolId;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.Learners.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        db.Learners.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/sections")]
public class SectionsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolClassSection input)
    {
        var s = await db.ClassSections.FindAsync(id);
        if (s is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, s.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = s.SchoolId;
        db.Entry(s).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(s);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var s = await db.ClassSections.FindAsync(id);
        if (s is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, s.SchoolId, out _) is { } authErr) return authErr;

        db.ClassSections.Remove(s);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/inventory")]
public class InventoryController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SchoolInventoryItem>> GetById(int id)
    {
        var item = await db.InventoryItems.FindAsync(id);
        return item is not null ? item : NotFound();
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolInventoryItem input)
    {
        var item = await db.InventoryItems.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = item.SchoolId;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.InventoryItems.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        db.InventoryItems.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/mooe")]
public class MooeController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolMooeDisbursal input)
    {
        var item = await db.MooeDisbursals.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = item.SchoolId;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.MooeDisbursals.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        db.MooeDisbursals.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/health")]
public class HealthController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolHealthRecord input)
    {
        var item = await db.HealthRecords.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = item.SchoolId;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.HealthRecords.FindAsync(id);
        if (item is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, item.SchoolId, out _) is { } authErr) return authErr;

        db.HealthRecords.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/enrollment-trends")]
public class EnrollmentTrendsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolEnrollmentTrend input)
    {
        var t = await db.EnrollmentTrends.FindAsync(id);
        if (t is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, t.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = t.SchoolId;
        db.Entry(t).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(t);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var t = await db.EnrollmentTrends.FindAsync(id);
        if (t is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, t.SchoolId, out _) is { } authErr) return authErr;

        db.EnrollmentTrends.Remove(t);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/movements")]
public class MovementsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolPersonnelMovement input)
    {
        var m = await db.PersonnelMovements.FindAsync(id);
        if (m is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, m.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = m.SchoolId;
        db.Entry(m).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(m);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var m = await db.PersonnelMovements.FindAsync(id);
        if (m is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, m.SchoolId, out _) is { } authErr) return authErr;

        db.PersonnelMovements.Remove(m);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/personnel")]
public class PersonnelController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<SchoolPersonnel>> GetAll([FromQuery] string? schoolId)
    {
        var q = db.Personnel.AsQueryable();
        if (!string.IsNullOrEmpty(schoolId)) q = q.Where(p => p.SchoolId == schoolId);
        return await q.ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SchoolPersonnel>> GetById(int id)
    {
        var p = await db.Personnel.FindAsync(id);
        return p is not null ? p : NotFound();
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolPersonnel input)
    {
        var p = await db.Personnel.FindAsync(id);
        if (p is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, p.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = p.SchoolId;
        PersonnelAccountHelper.ResolveEmail(input);
        db.Entry(p).CurrentValues.SetValues(input);
        await PersonnelAccountHelper.SyncUserAsync(db, p, input.LoginPassword);
        await db.SaveChangesAsync();
        return Ok(p);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var p = await db.Personnel.FindAsync(id);
        if (p is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, p.SchoolId, out _) is { } authErr) return authErr;

        var pEmail = PersonnelAccountHelper.ResolveEmail(p);
        var linkedUsers = await db.Users.Where(u =>
            u.SchoolId == p.SchoolId && u.Role == "School Personnel" && u.Email.ToLower() == pEmail).ToListAsync();
        if (linkedUsers.Count > 0) db.Users.RemoveRange(linkedUsers);

        db.Personnel.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/service-records")]
public class ServiceRecordsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SchoolServiceRecord>> GetById(int id)
    {
        var rec = await db.ServiceRecords.FindAsync(id);
        if (rec is null) return NotFound();
        rec.Entries = await db.ServiceRecordEntries
            .Where(e => e.ServiceRecordId == id)
            .OrderBy(e => e.SortOrder)
            .ThenBy(e => e.Id)
            .ToListAsync();
        return Ok(rec);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolServiceRecord input)
    {
        var rec = await db.ServiceRecords.FindAsync(id);
        if (rec is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, rec.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = rec.SchoolId;
        input.UpdatedAt = DateTime.UtcNow;
        db.Entry(rec).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();

        rec.Entries = await db.ServiceRecordEntries
            .Where(e => e.ServiceRecordId == id)
            .OrderBy(e => e.SortOrder)
            .ThenBy(e => e.Id)
            .ToListAsync();
        return Ok(rec);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var rec = await db.ServiceRecords.FindAsync(id);
        if (rec is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, rec.SchoolId, out _) is { } authErr) return authErr;

        var entries = await db.ServiceRecordEntries.Where(e => e.ServiceRecordId == id).ToListAsync();
        if (entries.Count > 0) db.ServiceRecordEntries.RemoveRange(entries);
        db.ServiceRecords.Remove(rec);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id:int}/entries")]
    public async Task<IActionResult> AddEntry(int id, [FromBody] ServiceRecordEntry entry)
    {
        var rec = await db.ServiceRecords.FindAsync(id);
        if (rec is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, rec.SchoolId, out _) is { } authErr) return authErr;

        var maxOrder = await db.ServiceRecordEntries
            .Where(e => e.ServiceRecordId == id)
            .Select(e => (int?)e.SortOrder)
            .MaxAsync() ?? 0;

        entry.Id = 0;
        entry.ServiceRecordId = id;
        entry.SchoolId = rec.SchoolId;
        if (entry.SortOrder <= 0) entry.SortOrder = maxOrder + 1;

        rec.UpdatedAt = DateTime.UtcNow;
        db.ServiceRecordEntries.Add(entry);
        await db.SaveChangesAsync();
        return Ok(entry);
    }

    [HttpPut("entries/{entryId:int}")]
    public async Task<IActionResult> UpdateEntry(int entryId, [FromBody] ServiceRecordEntry input)
    {
        var entry = await db.ServiceRecordEntries.FindAsync(entryId);
        if (entry is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, entry.SchoolId, out _) is { } authErr) return authErr;

        input.Id = entryId;
        input.ServiceRecordId = entry.ServiceRecordId;
        input.SchoolId = entry.SchoolId;
        if (input.SortOrder <= 0) input.SortOrder = entry.SortOrder;
        db.Entry(entry).CurrentValues.SetValues(input);

        var parent = await db.ServiceRecords.FindAsync(entry.ServiceRecordId);
        if (parent is not null) parent.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return Ok(entry);
    }

    [HttpDelete("entries/{entryId:int}")]
    public async Task<IActionResult> DeleteEntry(int entryId)
    {
        var entry = await db.ServiceRecordEntries.FindAsync(entryId);
        if (entry is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, entry.SchoolId, out _) is { } authErr) return authErr;

        var parent = await db.ServiceRecords.FindAsync(entry.ServiceRecordId);
        if (parent is not null) parent.UpdatedAt = DateTime.UtcNow;

        db.ServiceRecordEntries.Remove(entry);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/leave-applications")]
public class LeaveApplicationsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolLeaveApplication input)
    {
        var rec = await db.LeaveApplications.FindAsync(id);
        if (rec is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, rec.SchoolId, out _) is { } authErr) return authErr;

        input.Id = id;
        input.SchoolId = rec.SchoolId;
        input.CreatedAt = rec.CreatedAt;
        input.UpdatedAt = DateTime.UtcNow;
        if (string.IsNullOrWhiteSpace(input.EmployeeKey))
        {
            var mi = string.IsNullOrWhiteSpace(input.MiddleName) ? "" : $" {input.MiddleName.Trim()}";
            input.EmployeeKey = $"{input.LastName.Trim()}, {input.FirstName.Trim()}{mi}".Trim().ToUpperInvariant();
        }
        else
        {
            input.EmployeeKey = input.EmployeeKey.Trim().ToUpperInvariant();
        }
        db.Entry(rec).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(rec);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var rec = await db.LeaveApplications.FindAsync(id);
        if (rec is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, rec.SchoolId, out _) is { } authErr) return authErr;

        db.LeaveApplications.Remove(rec);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/leave-balances")]
public class LeaveBalancesController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var rec = await db.LeaveBalances.FindAsync(id);
        if (rec is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, rec.SchoolId, out _) is { } authErr) return authErr;

        db.LeaveBalances.Remove(rec);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/posts")]
public class PostsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<SchoolPost>> Get([FromQuery] string? schoolId, [FromQuery] string? moduleType, [FromQuery] int? limit)
    {
        var query = db.SchoolPosts.AsQueryable();
        if (!string.IsNullOrEmpty(schoolId)) query = query.Where(p => p.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(moduleType)) query = query.Where(p => p.ModuleType == moduleType);
        query = query.OrderByDescending(p => p.CreatedAt);
        if (limit.HasValue && limit > 0) query = query.Take(limit.Value);
        return await query.ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SchoolPost>> GetById(int id)
    {
        var post = await db.SchoolPosts.FindAsync(id);
        return post is not null ? post : NotFound();
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SchoolPost post)
    {
        if (string.Equals(post.SchoolId, "DISTRICT", StringComparison.OrdinalIgnoreCase))
        {
            if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } adminErr) return adminErr;
            post.SchoolId = "DISTRICT";
        }
        else if (SessionAuth.EnsureSchoolOwner(Request, post.SchoolId, out _) is { } authErr)
        {
            return authErr;
        }
        post.Id = 0;
        post.CreatedAt = DateTime.UtcNow;
        db.SchoolPosts.Add(post);
        await db.SaveChangesAsync();
        return Ok(post);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SchoolPost input)
    {
        var post = await db.SchoolPosts.FindAsync(id);
        if (post is null) return NotFound();
        if (string.Equals(post.SchoolId, "DISTRICT", StringComparison.OrdinalIgnoreCase))
        {
            if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } adminErr) return adminErr;
        }
        else if (SessionAuth.EnsureSchoolOwner(Request, post.SchoolId, out _) is { } authErr)
        {
            return authErr;
        }

        post.Title = input.Title;
        post.Description = input.Description;
        post.FileUrl = input.FileUrl;
        await db.SaveChangesAsync();
        return Ok(post);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var post = await db.SchoolPosts.FindAsync(id);
        if (post is null) return NotFound();
        if (string.Equals(post.SchoolId, "DISTRICT", StringComparison.OrdinalIgnoreCase))
        {
            if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } adminErr) return adminErr;
        }
        else if (SessionAuth.EnsureSchoolOwner(Request, post.SchoolId, out _) is { } authErr)
        {
            return authErr;
        }

        db.SchoolPosts.Remove(post);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/teachers")]
public class TeachersController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<SchoolTeacher>> Get([FromQuery] string? schoolId)
    {
        var q = db.SchoolTeachers.AsQueryable();
        if (!string.IsNullOrEmpty(schoolId)) q = q.Where(t => t.SchoolId == schoolId);
        return await q.ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SchoolTeacher teacher)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, teacher.SchoolId, out _) is { } authErr) return authErr;
        teacher.Id = 0;
        db.SchoolTeachers.Add(teacher);
        await db.SaveChangesAsync();
        return Ok(teacher);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var t = await db.SchoolTeachers.FindAsync(id);
        if (t is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwner(Request, t.SchoolId, out _) is { } authErr) return authErr;

        db.SchoolTeachers.Remove(t);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/documents")]
public class DocumentsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<PsdsDocument>> Get([FromQuery] string? schoolId, [FromQuery] string? category)
    {
        var q = db.PsdsDocuments.AsQueryable();
        if (!string.IsNullOrEmpty(schoolId) && schoolId != "ALL") q = q.Where(d => d.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(category)) q = q.Where(d => d.Category == category);
        return await q.OrderByDescending(d => d.CreatedAt).ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] PsdsDocument doc)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, doc.SchoolId, out _) is { } authErr) return authErr;
        doc.Id = 0;
        doc.CreatedAt = DateTime.UtcNow;
        db.PsdsDocuments.Add(doc);
        await db.SaveChangesAsync();
        return Ok(doc);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var doc = await db.PsdsDocuments.FindAsync(id);
        if (doc is null) return NotFound();
        if (SessionAuth.EnsureSchoolOwnerOrAdmin(Request, doc.SchoolId, out _) is { } authErr) return authErr;

        db.PsdsDocuments.Remove(doc);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Route("api/monitoring")]
public class MonitoringController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet("{schoolId}")]
    public async Task<ActionResult<SchoolMonitoring>> Get(string schoolId)
    {
        var m = await db.SchoolMonitoringRecords.FirstOrDefaultAsync(x => x.SchoolId == schoolId);
        if (m is null)
        {
            return Ok(new SchoolMonitoring { SchoolId = schoolId });
        }
        return Ok(m);
    }

    [HttpPost]
    public async Task<IActionResult> Upsert([FromBody] SchoolMonitoring record)
    {
        if (SessionAuth.EnsureSchoolOwner(Request, record.SchoolId, out _) is { } authErr) return authErr;
        var existing = await db.SchoolMonitoringRecords.FirstOrDefaultAsync(x => x.SchoolId == record.SchoolId);
        if (existing is not null)
        {
            existing.MaleStudents = record.MaleStudents;
            existing.FemaleStudents = record.FemaleStudents;
            existing.AttendanceRate = record.AttendanceRate;
            existing.AcademicPerformance = record.AcademicPerformance;
        }
        else
        {
            record.Id = 0;
            db.SchoolMonitoringRecords.Add(record);
        }
        await db.SaveChangesAsync();
        return Ok(existing ?? record);
    }
}

[ApiController]
[Route("api/psds")]
public class PsdsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet("profile")]
    public async Task<ActionResult<PsdsProfile>> GetProfile()
    {
        var p = await db.PsdsProfiles.FirstOrDefaultAsync();
        return p ?? new PsdsProfile();
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] PsdsProfile input)
    {
        if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } authErr) return authErr;
        var p = await db.PsdsProfiles.FirstOrDefaultAsync();
        if (p is null)
        {
            input.Id = 0;
            db.PsdsProfiles.Add(input);
        }
        else
        {
            p.Name = input.Name;
            p.Title = input.Title;
            p.Bio = input.Bio;
            p.Achievements = input.Achievements;
            p.PhotoUrl = input.PhotoUrl;
        }
        await db.SaveChangesAsync();
        return Ok(p ?? input);
    }

    [HttpGet("achievements")]
    public async Task<IEnumerable<PsdsAchievement>> GetAchievements() =>
        await db.PsdsAchievements.OrderByDescending(a => a.CreatedAt).ToListAsync();

    [HttpPost("achievements")]
    public async Task<IActionResult> AddAchievement([FromBody] PsdsAchievement a)
    {
        if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } authErr) return authErr;
        a.Id = 0;
        a.CreatedAt = DateTime.UtcNow;
        db.PsdsAchievements.Add(a);
        await db.SaveChangesAsync();
        return Ok(a);
    }

    [HttpDelete("achievements/{id:int}")]
    public async Task<IActionResult> DeleteAchievement(int id)
    {
        if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } authErr) return authErr;
        var a = await db.PsdsAchievements.FindAsync(id);
        if (a is null) return NotFound();
        db.PsdsAchievements.Remove(a);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

public record AckDistrictEventRequest(string? SchoolId, string? Name, string? Role);

[ApiController]
[Route("api/district-events")]
public class DistrictEventsController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DistrictProgramEvent>>> GetAll([FromQuery] string? schoolId, [FromQuery] string? priority)
    {
        var q = db.DistrictEvents.AsQueryable();
        if (!string.IsNullOrEmpty(schoolId) && schoolId != "ALL") q = q.Where(e => e.SchoolId == schoolId);
        if (!string.IsNullOrEmpty(priority) && priority != "ALL") q = q.Where(e => e.Priority == priority);
        return await q
            .OrderByDescending(e => e.IsPinned)
            .ThenBy(e => e.EventDate)
            .ThenByDescending(e => e.CreatedAt)
            .ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] DistrictProgramEvent input)
    {
        var targetSid = string.IsNullOrWhiteSpace(input.SchoolId) ? "DISTRICT" : input.SchoolId.Trim();
        if (string.Equals(targetSid, "DISTRICT", StringComparison.OrdinalIgnoreCase))
        {
            if (SessionAuth.EnsureSystemAdmin(Request, out var admin) is { } adminErr) return adminErr;
            if (string.IsNullOrWhiteSpace(input.PostedBy)) input.PostedBy = admin?.Name ?? "PSDS";
            if (string.IsNullOrWhiteSpace(input.PostedRole)) input.PostedRole = admin?.Role ?? "Superintendent";
        }
        else
        {
            if (SessionAuth.EnsureSchoolOwnerOrAdmin(Request, targetSid, out var user) is { } authErr) return authErr;
            if (string.IsNullOrWhiteSpace(input.PostedBy)) input.PostedBy = user?.Name ?? "";
            if (string.IsNullOrWhiteSpace(input.PostedRole)) input.PostedRole = user?.Role ?? "";
        }

        input.Id = 0;
        input.SchoolId = targetSid;
        input.CreatedAt = DateTime.UtcNow;
        input.UpdatedAt = DateTime.UtcNow;
        if (string.IsNullOrWhiteSpace(input.AcknowledgementsJson)) input.AcknowledgementsJson = "[]";
        db.DistrictEvents.Add(input);
        await db.SaveChangesAsync();
        return Ok(input);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] DistrictProgramEvent input)
    {
        var ev = await db.DistrictEvents.FindAsync(id);
        if (ev is null) return NotFound();

        if (string.Equals(ev.SchoolId, "DISTRICT", StringComparison.OrdinalIgnoreCase))
        {
            if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } adminErr) return adminErr;
        }
        else
        {
            if (SessionAuth.EnsureSchoolOwnerOrAdmin(Request, ev.SchoolId, out _) is { } authErr) return authErr;
        }

        input.Id = id;
        input.SchoolId = ev.SchoolId;
        input.CreatedAt = ev.CreatedAt;
        input.UpdatedAt = DateTime.UtcNow;
        if (string.IsNullOrWhiteSpace(input.AcknowledgementsJson)) input.AcknowledgementsJson = ev.AcknowledgementsJson;
        db.Entry(ev).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(ev);
    }

    [HttpPost("{id:int}/acknowledge")]
    public async Task<IActionResult> Acknowledge(int id, [FromBody] AckDistrictEventRequest req)
    {
        if (!SessionAuth.TryAuthenticate(Request, out var user) || user is null)
        {
            return Unauthorized(new { message = "Please sign in with your School Head, Teacher, or Staff account to confirm receipt." });
        }

        var ev = await db.DistrictEvents.FindAsync(id);
        if (ev is null) return NotFound();

        var list = System.Text.Json.JsonSerializer.Deserialize<List<Dictionary<string, string>>>(ev.AcknowledgementsJson ?? "[]") ?? new();
        var ackName = !string.IsNullOrWhiteSpace(req?.Name) ? req.Name.Trim() : user.Name;
        var ackSid = !string.IsNullOrWhiteSpace(user.SchoolId) ? user.SchoolId : (req?.SchoolId ?? "DISTRICT");
        var ackRole = !string.IsNullOrWhiteSpace(req?.Role) ? req.Role.Trim() : user.Role;

        var already = list.Any(x =>
            string.Equals(x.GetValueOrDefault("schoolId"), ackSid, StringComparison.OrdinalIgnoreCase) &&
            string.Equals(x.GetValueOrDefault("name"), ackName, StringComparison.OrdinalIgnoreCase));

        if (!already)
        {
            list.Add(new Dictionary<string, string>
            {
                ["schoolId"] = ackSid,
                ["name"] = ackName,
                ["role"] = ackRole,
                ["acknowledgedAt"] = DateTime.UtcNow.ToString("o")
            });
            ev.AcknowledgementsJson = System.Text.Json.JsonSerializer.Serialize(list);
            ev.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();
        }
        return Ok(ev);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var ev = await db.DistrictEvents.FindAsync(id);
        if (ev is null) return NotFound();
        if (string.Equals(ev.SchoolId, "DISTRICT", StringComparison.OrdinalIgnoreCase))
        {
            if (SessionAuth.EnsureSystemAdmin(Request, out _) is { } adminErr) return adminErr;
        }
        else
        {
            if (SessionAuth.EnsureSchoolOwnerOrAdmin(Request, ev.SchoolId, out _) is { } authErr) return authErr;
        }
        db.DistrictEvents.Remove(ev);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
