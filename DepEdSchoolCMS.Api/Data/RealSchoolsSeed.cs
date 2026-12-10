using DepEdSchoolCMS.Api.Models;

namespace DepEdSchoolCMS.Api.Data;

public static class RealSchoolsSeed
{
    public static readonly string[] DummySchoolIds = { "101235", "300345", "101929", "101234", "101928" };
    public static readonly string[] DummyUserEmails = { "principal.umingan@deped.gov.ph", "principal.flores@deped.gov.ph" };

    public record OfficialSchoolDef(
        string SchoolId,
        string Name,
        string Level,
        string Zone,
        string Principal,
        string Address,
        string GradeLevels,
        string LoginEmail
    );

    public static readonly OfficialSchoolDef[] OfficialSchools =
    {
        new("102094", "Bantug Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Bantug, Umingan, Pangasinan", "Kinder to Grade 6", "principal.bantuges@deped.gov.ph"),
        new("102095", "Baracbac Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Baracbac, Umingan, Pangasinan", "Kinder to Grade 6", "principal.baracbaces@deped.gov.ph"),
        new("102096", "Cabangaran Integrated School", "Integrated School", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Cabangaran, Umingan, Pangasinan", "Kinder to Grade 10", "principal.cabangaranis@deped.gov.ph"),
        new("102097", "Cadiz Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Cadiz, Umingan, Pangasinan", "Kinder to Grade 6", "principal.cadizes@deped.gov.ph"),
        new("102098", "Carosalesan Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Carosalesan, Umingan, Pangasinan", "Kinder to Grade 6", "principal.carosalesanes@deped.gov.ph"),
        new("102099", "Casilan Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Casilan, Umingan, Pangasinan", "Kinder to Grade 6", "principal.casilanes@deped.gov.ph"),
        new("102100", "Concepcion Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Concepcion, Umingan, Pangasinan", "Kinder to Grade 6", "principal.concepciones@deped.gov.ph"),
        new("102101", "Diaz Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Diaz, Umingan, Pangasinan", "Kinder to Grade 6", "principal.diazes@deped.gov.ph"),
        new("102102", "Digap-Fulgosino Community School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Umingan, Pangasinan", "Kinder to Grade 6", "principal.digapfulgosino@deped.gov.ph"),
        new("102103", "Diket Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Diket, Umingan, Pangasinan", "Kinder to Grade 6", "principal.diketes@deped.gov.ph"),
        new("102104", "Don Alberto Vergara Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Cabatuan, Umingan, Pangasinan", "Kinder to Grade 6", "principal.donalbertovergara@deped.gov.ph"),
        new("137310", "Don Justo Abalos Community School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Don Justo Abalos, Umingan, Pangasinan", "Kinder to Grade 6", "principal.donjustoabalos@deped.gov.ph"),
        new("502792", "Don Montano Central Integrated School", "Integrated School", "UMINGAN DISTRICT II", "Dr. Armando Villa De Guzman, School Principal III", "Brgy. Don Montano, Umingan, Pangasinan", "Kindergarten to Grade 9, ALS", "principal.donmontano@deped.gov.ph"),
        new("102106", "Gonzales Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Gonzales, Umingan, Pangasinan", "Kinder to Grade 6", "principal.gonzaleses@deped.gov.ph"),
        new("102107", "Luna Este Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Luna Este, Umingan, Pangasinan", "Kinder to Grade 6", "principal.lunaestees@deped.gov.ph"),
        new("102108", "Luna Weste Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Luna Weste, Umingan, Pangasinan", "Kinder to Grade 6", "principal.lunawestees@deped.gov.ph"),
        new("102109", "Maseil-seil Alo-o Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Maseil-seil, Umingan, Pangasinan", "Kinder to Grade 6", "principal.maseilseiles@deped.gov.ph"),
        new("102110", "Nampalcan-Molina Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Nampalcan, Umingan, Pangasinan", "Kinder to Grade 6", "principal.nampalcanes@deped.gov.ph"),
        new("102111", "Pangangaan Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Pangangaan, Umingan, Pangasinan", "Kinder to Grade 6", "principal.pangangaan@deped.gov.ph"),
        new("102112", "Pemienta Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Pemienta, Umingan, Pangasinan", "Kinder to Grade 6", "principal.pemientaes@deped.gov.ph"),
        new("102113", "Prado Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Prado, Umingan, Pangasinan", "Kinder to Grade 6", "principal.pradoes@deped.gov.ph"),
        new("102114", "Resurreccion Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Resurreccion, Umingan, Pangasinan", "Kinder to Grade 6", "principal.resurrecciones@deped.gov.ph"),
        new("102115", "Ricos Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. Ricos, Umingan, Pangasinan", "Kinder to Grade 6", "principal.ricoses@deped.gov.ph"),
        new("102116", "San Juan Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. San Juan, Umingan, Pangasinan", "Kinder to Grade 6", "principal.sanjuanes@deped.gov.ph"),
        new("102117", "San Pablo Elementary School", "Elementary", "UMINGAN DISTRICT II", "School Head / TIC", "Brgy. San Pablo, Umingan, Pangasinan", "Kinder to Grade 6", "principal.sanpabloes@deped.gov.ph"),
        new("300401", "San Vicente Integrated School", "Integrated School", "UMINGAN DISTRICT II", "Sir Frederick Bello", "Brgy. San Vicente, Umingan, Pangasinan", "Kinder to Grade 10", "principal.sanvicente@deped.gov.ph"),
        new("101236", "Sta. Rosa Elementary School", "Elementary", "UMINGAN DISTRICT II", "Mam Len P. Benter TIC", "Brgy. Sta. Rosa, Umingan, Pangasinan", "Kinder to Grade 6", "principal.starosa@deped.gov.ph"),
        new("300283", "Baracbac National High School", "Secondary", "UMINGAN DISTRICT II", "School Head / Principal", "Brgy. Baracbac, Umingan, Pangasinan", "Grade 7 to Grade 12", "principal.baracbacnhs@deped.gov.ph"),
        new("300327", "Maseil-seil Alo-o National High School (MANHS)", "Secondary", "UMINGAN DISTRICT II", "School Head / Principal", "Brgy. Maseil-seil, Umingan, Pangasinan", "Grade 7 to Grade 12", "principal.manhs@deped.gov.ph"),
        new("300338", "Prado National High School", "Secondary", "UMINGAN DISTRICT II", "School Head / Principal", "Brgy. Prado, Umingan, Pangasinan", "Grade 7 to Grade 12", "principal.pradonhs@deped.gov.ph")
    };

    public static void EnsureRealSchoolsSynced(SchoolCmsDbContext db)
    {
        // 1. Purge legacy dummy schools & dummy test data
        var dummySchools = db.DistrictSchools.Where(s => DummySchoolIds.Contains(s.SchoolId)).ToList();
        if (dummySchools.Count > 0) db.DistrictSchools.RemoveRange(dummySchools);

        var dummyUsers = db.Users
            .Where(u => DummySchoolIds.Contains(u.SchoolId) || DummyUserEmails.Contains(u.Email.ToLower()))
            .ToList();
        if (dummyUsers.Count > 0) db.Users.RemoveRange(dummyUsers);

        var dummyPersonnel = db.Personnel.Where(p => DummySchoolIds.Contains(p.SchoolId)).ToList();
        if (dummyPersonnel.Count > 0) db.Personnel.RemoveRange(dummyPersonnel);

        var dummyPosts = db.SchoolPosts.Where(p => DummySchoolIds.Contains(p.SchoolId)).ToList();
        if (dummyPosts.Count > 0) db.SchoolPosts.RemoveRange(dummyPosts);

        var dummyFiles = db.SchoolFiles.Where(f => DummySchoolIds.Contains(f.SchoolId)).ToList();
        if (dummyFiles.Count > 0) db.SchoolFiles.RemoveRange(dummyFiles);

        var dummyMon = db.SchoolMonitoringRecords.Where(m => DummySchoolIds.Contains(m.SchoolId)).ToList();
        if (dummyMon.Count > 0) db.SchoolMonitoringRecords.RemoveRange(dummyMon);

        var dummyLearners = db.Learners.Where(l => DummySchoolIds.Contains(l.SchoolId)).ToList();
        if (dummyLearners.Count > 0) db.Learners.RemoveRange(dummyLearners);

        var dummyInv = db.InventoryItems.Where(i => DummySchoolIds.Contains(i.SchoolId)).ToList();
        if (dummyInv.Count > 0) db.InventoryItems.RemoveRange(dummyInv);

        var dummyHealth = db.HealthRecords.Where(h => DummySchoolIds.Contains(h.SchoolId)).ToList();
        if (dummyHealth.Count > 0) db.HealthRecords.RemoveRange(dummyHealth);

        if (db.ChangeTracker.HasChanges()) db.SaveChanges();

        // 2. Insert all 30 Official Umingan District II Schools (preserving existing 502792 / custom data)
        var existingSids = db.DistrictSchools.Select(s => s.SchoolId).ToHashSet();
        foreach (var def in OfficialSchools)
        {
            if (existingSids.Contains(def.SchoolId)) continue;
            db.DistrictSchools.Add(new DistrictSchool
            {
                SchoolId = def.SchoolId,
                Name = def.Name,
                Level = def.Level,
                Zone = def.Zone,
                Principal = def.Principal,
                Status = "Operational",
                Address = def.Address,
                GradeLevels = def.GradeLevels,
                Classification = def.Level == "Secondary"
                    ? "Public Secondary High School"
                    : def.Level == "Integrated School"
                        ? "Public Integrated School"
                        : "Public Elementary School"
            });
        }
        if (db.ChangeTracker.HasChanges()) db.SaveChanges();

        // 3. Provision School Head Login for each real school if none exists
        var existingEmails = db.Users.Select(u => u.Email.ToLower()).ToHashSet();
        foreach (var def in OfficialSchools)
        {
            if (existingEmails.Contains(def.LoginEmail.ToLower())) continue;
            existingEmails.Add(def.LoginEmail.ToLower());
            db.Users.Add(new DepEdUser
            {
                Email = def.LoginEmail.ToLower(),
                Password = "school123",
                Role = "School Head",
                SchoolId = def.SchoolId,
                Name = def.Principal == "School Head / TIC" || def.Principal == "School Head / Principal"
                    ? $"{def.Name} School Head"
                    : def.Principal,
                IsVerified = true
            });
        }
        if (db.ChangeTracker.HasChanges()) db.SaveChanges();
    }
}
