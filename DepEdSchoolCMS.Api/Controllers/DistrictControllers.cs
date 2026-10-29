using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DepEdSchoolCMS.Api.Data;
using DepEdSchoolCMS.Api.Models;

namespace DepEdSchoolCMS.Api.Controllers;

public record LoginRequest(string Email, string Password);

[ApiController]
[Route("api/auth")]
public class AuthController(SchoolCmsDbContext db) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<DepEdUser>> Login([FromBody] LoginRequest req)
    {
        var cleanEmail = req.Email.Trim().ToLower();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == cleanEmail && u.Password == req.Password);
        if (user == null)
        {
            return Unauthorized(new { message = "Invalid administrator or school credentials." });
        }
        return Ok(user);
    }

    [HttpGet("users")]
    public async Task<IEnumerable<DepEdUser>> GetUsers() => await db.Users.ToListAsync();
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
    public async Task<ActionResult<DistrictSchool>> Create([FromBody] DistrictSchool school)
    {
        var existing = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == school.SchoolId);
        if (existing is not null)
        {
            db.Entry(existing).CurrentValues.SetValues(school);
            await db.SaveChangesAsync();
            return Ok(existing);
        }

        db.DistrictSchools.Add(school);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { schoolId = school.SchoolId }, school);
    }

    [HttpPut("{schoolId}")]
    public async Task<IActionResult> Update(string schoolId, [FromBody] DistrictSchool input)
    {
        var school = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
        if (school is null) return NotFound();

        input.Id = school.Id;
        input.SchoolId = schoolId;
        db.Entry(school).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(school);
    }

    [HttpDelete("{schoolId}")]
    public async Task<IActionResult> Delete(string schoolId)
    {
        var school = await db.DistrictSchools.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
        if (school is null) return NotFound();

        db.DistrictSchools.Remove(school);

        // Also remove associated user if present
        var user = await db.Users.FirstOrDefaultAsync(u => u.SchoolId == schoolId);
        if (user is not null) db.Users.Remove(user);

        await db.SaveChangesAsync();
        return NoContent();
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
    public async Task<ActionResult<SchoolPersonnel>> AddPersonnel(string schoolId, [FromBody] SchoolPersonnel p)
    {
        p.Id = 0;
        p.SchoolId = schoolId;
        db.Personnel.Add(p);
        await db.SaveChangesAsync();
        return Ok(p);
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
    public async Task<ActionResult<SchoolLearner>> AddLearner(string schoolId, [FromBody] SchoolLearner l)
    {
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
    public async Task<ActionResult<SchoolClassSection>> AddSection(string schoolId, [FromBody] SchoolClassSection s)
    {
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
    public async Task<ActionResult<SchoolInventoryItem>> AddInventory(string schoolId, [FromBody] SchoolInventoryItem item)
    {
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
    public async Task<ActionResult<SchoolMooeDisbursal>> AddMooe(string schoolId, [FromBody] SchoolMooeDisbursal m)
    {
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
    public async Task<ActionResult<SchoolHealthRecord>> AddHealth(string schoolId, [FromBody] SchoolHealthRecord h)
    {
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
    public async Task<ActionResult<SchoolEnrollmentTrend>> AddEnrollmentTrend(string schoolId, [FromBody] SchoolEnrollmentTrend t)
    {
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
    public async Task<ActionResult<SchoolPersonnelMovement>> AddMovement(string schoolId, [FromBody] SchoolPersonnelMovement m)
    {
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

    [HttpPost("{schoolId}/files")]
    public async Task<ActionResult<SchoolFileItem>> AddFile(string schoolId, [FromBody] SchoolFileItem f)
    {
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
        input.Id = id;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.Learners.FindAsync(id);
        if (item is null) return NotFound();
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
        input.Id = id;
        db.Entry(s).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(s);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var s = await db.ClassSections.FindAsync(id);
        if (s is null) return NotFound();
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
        input.Id = id;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.InventoryItems.FindAsync(id);
        if (item is null) return NotFound();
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
        input.Id = id;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.MooeDisbursals.FindAsync(id);
        if (item is null) return NotFound();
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
        input.Id = id;
        db.Entry(item).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.HealthRecords.FindAsync(id);
        if (item is null) return NotFound();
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
        input.Id = id;
        db.Entry(t).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(t);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var t = await db.EnrollmentTrends.FindAsync(id);
        if (t is null) return NotFound();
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
        input.Id = id;
        db.Entry(m).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(m);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var m = await db.PersonnelMovements.FindAsync(id);
        if (m is null) return NotFound();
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
        input.Id = id;
        db.Entry(p).CurrentValues.SetValues(input);
        await db.SaveChangesAsync();
        return Ok(p);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var p = await db.Personnel.FindAsync(id);
        if (p is null) return NotFound();
        db.Personnel.Remove(p);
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
    public async Task<ActionResult<SchoolPost>> Create([FromBody] SchoolPost post)
    {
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
    public async Task<ActionResult<SchoolTeacher>> Create([FromBody] SchoolTeacher teacher)
    {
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
    public async Task<ActionResult<PsdsDocument>> Create([FromBody] PsdsDocument doc)
    {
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
            // return default baseline
            return Ok(new SchoolMonitoring { SchoolId = schoolId });
        }
        return Ok(m);
    }

    [HttpPost]
    public async Task<ActionResult<SchoolMonitoring>> Upsert([FromBody] SchoolMonitoring record)
    {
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
    public async Task<ActionResult<PsdsAchievement>> AddAchievement([FromBody] PsdsAchievement a)
    {
        a.Id = 0;
        a.CreatedAt = DateTime.UtcNow;
        db.PsdsAchievements.Add(a);
        await db.SaveChangesAsync();
        return Ok(a);
    }

    [HttpDelete("achievements/{id:int}")]
    public async Task<IActionResult> DeleteAchievement(int id)
    {
        var a = await db.PsdsAchievements.FindAsync(id);
        if (a is null) return NotFound();
        db.PsdsAchievements.Remove(a);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
