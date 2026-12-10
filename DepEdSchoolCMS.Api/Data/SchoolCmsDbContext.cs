using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using DepEdSchoolCMS.Api.Models;

namespace DepEdSchoolCMS.Api.Data;

public class SchoolCmsDbContext : DbContext
{
    public SchoolCmsDbContext(DbContextOptions<SchoolCmsDbContext> options) : base(options) { }

    public DbSet<SchoolProfile> SchoolProfiles => Set<SchoolProfile>();
    public DbSet<DistrictSchool> DistrictSchools => Set<DistrictSchool>();
    public DbSet<SchoolPersonnel> Personnel => Set<SchoolPersonnel>();
    public DbSet<SchoolClassSection> ClassSections => Set<SchoolClassSection>();
    public DbSet<SchoolEnrollmentTrend> EnrollmentTrends => Set<SchoolEnrollmentTrend>();
    public DbSet<SchoolPersonnelMovement> PersonnelMovements => Set<SchoolPersonnelMovement>();
    public DbSet<SalaryScheduleRate> SalarySchedules => Set<SalaryScheduleRate>();

    public DbSet<SchoolLearner> Learners => Set<SchoolLearner>();
    public DbSet<SchoolInventoryItem> InventoryItems => Set<SchoolInventoryItem>();
    public DbSet<SchoolMooeDisbursal> MooeDisbursals => Set<SchoolMooeDisbursal>();
    public DbSet<SchoolHealthRecord> HealthRecords => Set<SchoolHealthRecord>();
    public DbSet<SchoolFileItem> SchoolFiles => Set<SchoolFileItem>();
    public DbSet<SchoolServiceRecord> ServiceRecords => Set<SchoolServiceRecord>();
    public DbSet<ServiceRecordEntry> ServiceRecordEntries => Set<ServiceRecordEntry>();
    public DbSet<SchoolLeaveBalance> LeaveBalances => Set<SchoolLeaveBalance>();
    public DbSet<SchoolLeaveApplication> LeaveApplications => Set<SchoolLeaveApplication>();

    public DbSet<SchoolPost> SchoolPosts => Set<SchoolPost>();
    public DbSet<SchoolTeacher> SchoolTeachers => Set<SchoolTeacher>();
    public DbSet<SchoolMonitoring> SchoolMonitoringRecords => Set<SchoolMonitoring>();
    public DbSet<PsdsProfile> PsdsProfiles => Set<PsdsProfile>();
    public DbSet<PsdsAchievement> PsdsAchievements => Set<PsdsAchievement>();
    public DbSet<PsdsDocument> PsdsDocuments => Set<PsdsDocument>();
    public DbSet<DepEdUser> Users => Set<DepEdUser>();

    public DbSet<Article> Articles => Set<Article>();
    public DbSet<Announcement> Announcements => Set<Announcement>();
    public DbSet<EventItem> Events => Set<EventItem>();
    public DbSet<DistrictProgramEvent> DistrictEvents => Set<DistrictProgramEvent>();
}

public static class SeedData
{
    public static void Initialize(SchoolCmsDbContext db)
    {
        // Ensure new SQLite tables exist
        db.Database.ExecuteSqlRaw(@"
            CREATE TABLE IF NOT EXISTS Learners (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                LRN TEXT,
                FullName TEXT,
                LastName TEXT,
                FirstName TEXT,
                MiddleName TEXT,
                Sex TEXT,
                BirthDate TEXT,
                Age INTEGER,
                GradeLevel TEXT,
                Section TEXT,
                Adviser TEXT,
                GuardianName TEXT,
                GuardianContact TEXT,
                Address TEXT,
                Is4PsBeneficiary INTEGER,
                NutritionalStatus TEXT,
                EnrollmentStatus TEXT,
                SchoolYear TEXT
            );

            CREATE TABLE IF NOT EXISTS InventoryItems (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                PropertyNumber TEXT,
                ItemName TEXT,
                Category TEXT,
                Quantity INTEGER,
                Unit TEXT,
                Condition TEXT,
                Location TEXT,
                SourceOfFund TEXT,
                DateAcquired TEXT,
                EstimatedValue REAL,
                CustodianPerson TEXT
            );

            CREATE TABLE IF NOT EXISTS MooeDisbursals (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                MonthPeriod TEXT,
                ActivityTitle TEXT,
                Category TEXT,
                AmountAllocated REAL,
                AmountDisbursed REAL,
                DisbursementDate TEXT,
                VoucherNumber TEXT,
                LiquidationStatus TEXT,
                Remarks TEXT
            );

            CREATE TABLE IF NOT EXISTS HealthRecords (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                SchoolYear TEXT,
                BaselinePeriod TEXT,
                TotalWeighed INTEGER,
                NormalCount INTEGER,
                WastedCount INTEGER,
                SeverelyWastedCount INTEGER,
                OverweightCount INTEGER,
                SbfpBeneficiaries INTEGER,
                DewormedCount INTEGER,
                FourPsCount INTEGER,
                WashFacilitiesStatus TEXT,
                SchoolNurseOrCoordinator TEXT
            );

            CREATE TABLE IF NOT EXISTS SchoolFiles (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                Category TEXT,
                Title TEXT,
                Description TEXT,
                SchoolYear TEXT,
                ActivityDate TEXT,
                FileUrl TEXT,
                FileName TEXT,
                FileType TEXT,
                FileSize TEXT,
                Tags TEXT,
                ReferenceNumber TEXT,
                Amount REAL,
                CustodianOrUploader TEXT,
                CreatedAt TEXT
            );

            CREATE TABLE IF NOT EXISTS ServiceRecords (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                PersonnelId INTEGER,
                EmployeeName TEXT NOT NULL,
                MaidenName TEXT,
                BirthDate TEXT,
                BirthPlace TEXT,
                FirstDayOfService TEXT,
                Tin TEXT,
                GsisBpNumber TEXT,
                EmployeeNumber TEXT,
                CertifiedCorrectName TEXT,
                CertifiedCorrectTitle TEXT,
                CertifiedByName TEXT,
                CertifiedByTitle TEXT,
                NotedByName TEXT,
                NotedByTitle TEXT,
                UpdatedAt TEXT
            );

            CREATE TABLE IF NOT EXISTS ServiceRecordEntries (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                ServiceRecordId INTEGER NOT NULL,
                SchoolId TEXT NOT NULL,
                SortOrder INTEGER NOT NULL DEFAULT 1,
                DateFrom TEXT,
                DateTo TEXT,
                Designation TEXT,
                Status TEXT,
                Salary TEXT,
                OfficeEntityDiv TEXT,
                LeaveAbsWop TEXT,
                SeparationDate TEXT,
                SeparationCause TEXT,
                Remarks TEXT
            );

            CREATE TABLE IF NOT EXISTS LeaveBalances (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                PersonnelId INTEGER,
                EmployeeKey TEXT NOT NULL,
                EmployeeName TEXT NOT NULL,
                Position TEXT,
                PersonnelGroup TEXT,
                MonthlySalary REAL NOT NULL DEFAULT 0,
                VlEarned REAL NOT NULL DEFAULT 15,
                SlEarned REAL NOT NULL DEFAULT 15,
                ServiceCredits REAL NOT NULL DEFAULT 0,
                WellnessQuota REAL NOT NULL DEFAULT 5,
                SplQuota REAL NOT NULL DEFAULT 3,
                ForcedLeaveQuota REAL NOT NULL DEFAULT 5,
                CalamityQuota REAL NOT NULL DEFAULT 5,
                AsOfDate TEXT,
                LastAccrualMonth TEXT,
                Remarks TEXT,
                UpdatedAt TEXT
            );

            CREATE TABLE IF NOT EXISTS LeaveApplications (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL,
                PersonnelId INTEGER,
                EmployeeKey TEXT NOT NULL,
                OfficeDepartment TEXT,
                LastName TEXT,
                FirstName TEXT,
                MiddleName TEXT,
                DateOfFiling TEXT,
                Position TEXT,
                Salary REAL NOT NULL DEFAULT 0,
                PersonnelGroup TEXT,
                LeaveType TEXT NOT NULL,
                LeaveDetailsType TEXT,
                LeaveDetailsSpecify TEXT,
                WorkingDaysApplied REAL NOT NULL DEFAULT 1,
                InclusiveDates TEXT,
                Commutation TEXT,
                CertAsOfDate TEXT,
                VlTotalEarned REAL NOT NULL DEFAULT 0,
                VlLessThisApp REAL NOT NULL DEFAULT 0,
                VlBalance REAL NOT NULL DEFAULT 0,
                SlTotalEarned REAL NOT NULL DEFAULT 0,
                SlLessThisApp REAL NOT NULL DEFAULT 0,
                SlBalance REAL NOT NULL DEFAULT 0,
                Recommendation TEXT,
                DisapprovalReason TEXT,
                ApprovedDaysWithPay REAL NOT NULL DEFAULT 0,
                ApprovedDaysWithoutPay REAL NOT NULL DEFAULT 0,
                ApprovedOthersSpecify TEXT,
                Status TEXT,
                CertifyingOfficerName TEXT,
                CertifyingOfficerTitle TEXT,
                RecommendingOfficerName TEXT,
                RecommendingOfficerTitle TEXT,
                ApprovingOfficerName TEXT,
                ApprovingOfficerTitle TEXT,
                CreatedAt TEXT,
                UpdatedAt TEXT
            );

            CREATE TABLE IF NOT EXISTS DistrictEvents (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                SchoolId TEXT NOT NULL DEFAULT 'DISTRICT',
                ScopeLabel TEXT,
                Category TEXT,
                Priority TEXT DEFAULT 'Urgent',
                TargetAudiencesJson TEXT,
                Title TEXT NOT NULL,
                Description TEXT,
                EventDate TEXT,
                EventTime TEXT,
                DeadlineDate TEXT,
                VenueOrLink TEXT,
                MemoRefNumber TEXT,
                RequiredAction TEXT,
                AttachmentUrl TEXT,
                PostedBy TEXT,
                PostedRole TEXT,
                IsPinned INTEGER NOT NULL DEFAULT 0,
                AcknowledgementsJson TEXT,
                CreatedAt TEXT,
                UpdatedAt TEXT
            );
        ");

        // 1. School Profile
        if (!db.SchoolProfiles.Any())
        {
            db.SchoolProfiles.Add(new SchoolProfile
            {
                SchoolName = "Don Montano Central Integrated School",
                SchoolId = "502792",
                Region = "Region I - Ilocos Region",
                Division = "Schools Division Office of Pangasinan II",
                District = "Umingan District II",
                Address = "Don Montano, Umingan, Pangasinan",
                Email = "502792@deped.gov.ph",
                Phone = "09171148527",
                SchoolHead = "Dr. Armando Villa De Guzman, School Principal III",
                Vision = "We dream of Filipinos who passionately love their country and whose values and competencies enable them to realize their full potential and contribute meaningfully to building the nation.",
                Mission = "To protect and promote the right of every Filipino to quality, equitable, culture-based, and complete basic education.",
                CoreValues = "Maka-Diyos, Maka-tao, Makakalikasan, Makabansa"
            });
            db.SaveChanges();
        }

        // 2. PSDS Profile
        if (!db.PsdsProfiles.Any())
        {
            db.PsdsProfiles.Add(new PsdsProfile
            {
                DistrictId = "umingan-district",
                Name = "Dr. Ruby Almonte Balignasay, PSDS",
                Title = "Public Schools District Supervisor",
                Bio = "Pioneering digital governance, educational equity, and instructional excellence across Umingan District II public institutions.",
                Achievements = "🏆 National Awardee - Outstanding District Supervisor (2025)\n📜 Author of District Memo on AI & Digital Classroom Integration\n🎓 Doctor of Education in Educational Management\n🏅 37 Years of Distinguished Public Service in Basic Education"
            });
            db.SaveChanges();
        }

        // 3. Authenticated Accounts
        if (!db.Users.Any())
        {
            db.Users.AddRange(
                new DepEdUser
                {
                    Email = "admin@deped.gov.ph",
                    Password = "admin123",
                    Role = "Superintendent",
                    Name = "Dr. Ruby Almonte Balignasay, PSDS",
                    IsVerified = true
                },
                new DepEdUser
                {
                    Email = "principal.donmontano@deped.gov.ph",
                    Password = "school123",
                    Role = "School Head",
                    SchoolId = "502792",
                    Name = "Dr. Armando Villa De Guzman",
                    IsVerified = true
                },
                new DepEdUser
                {
                    Email = "armando.deguzman100@deped.gov.ph",
                    Password = "school123",
                    Role = "School Head",
                    SchoolId = "502792",
                    Name = "Dr. Armando Villa De Guzman",
                    IsVerified = true
                },
                new DepEdUser
                {
                    Email = "principal.umingan@deped.gov.ph",
                    Password = "school123",
                    Role = "School Head",
                    SchoolId = "101928",
                    Name = "Dr. Maria Santos",
                    IsVerified = true
                },
                new DepEdUser
                {
                    Email = "principal.flores@deped.gov.ph",
                    Password = "school123",
                    Role = "School Head",
                    SchoolId = "101929",
                    Name = "Mrs. Elena Ramos",
                    IsVerified = true
                }
            );
            db.SaveChanges();
        }
        else if (!db.Users.Any(u => u.Email.ToLower() == "principal.flores@deped.gov.ph"))
        {
            db.Users.Add(new DepEdUser
            {
                Email = "principal.flores@deped.gov.ph",
                Password = "school123",
                Role = "School Head",
                SchoolId = "101929",
                Name = "Mrs. Elena Ramos",
                IsVerified = true
            });
            db.SaveChanges();
        }

        // 4. District Schools Directory
        if (!db.DistrictSchools.Any())
        {
            db.DistrictSchools.AddRange(
                new DistrictSchool
                {
                    SchoolId = "502792",
                    Name = "Don Montano Central Integrated School",
                    Level = "Integrated School",
                    Zone = "Umingan District II",
                    Principal = "Dr. Armando Villa De Guzman, School Principal III",
                    Contact = "09171148527",
                    Motto = "Excellence in Service, Integrity in Character",
                    Bio = "Leading the charge in digital transformation, curriculum innovation, learner equity, and child-friendly educational environments across Umingan District II.",
                    Status = "Operational",
                    Address = "Don Montano, Umingan, Pangasinan",
                    GradeLevels = "Kindergarten to Grade 9, ALS",
                    TotalEnrollment = 582, // 549 regular + 33 ALS
                    TeachingCount = 25,
                    NonTeachingCount = 8,
                    OtherPersonnelCount = 10,
                    ClassroomsCount = 18,
                    Facilities = "E-Classroom (DCP), Science Lab, Covered Gym, Reading Center, Gulayan sa Paaralan",
                    Programs = "ALS (Elementary & JHS), Catch-up Fridays, Early Language Literacy, Reading Remediation",
                    Classification = "Public Integrated School",
                    SpecialCurricular = "Special Program in Journalism (SPJ), Science Class, Scouting"
                },
                new DistrictSchool
                {
                    SchoolId = "101928",
                    Name = "Umingan Central National High School",
                    Level = "Secondary",
                    Zone = "Cluster 1",
                    Principal = "Dr. Maria Santos, Principal III",
                    Contact = "(075) 555-0211",
                    Motto = "Nurturing 21st-Century Leaders",
                    Bio = "Comprehensive secondary education with academic and TVL tracks.",
                    Status = "Operational",
                    Address = "Poblacion, Umingan, Pangasinan",
                    GradeLevels = "Grade 7 to Grade 12",
                    TotalEnrollment = 1420,
                    TeachingCount = 54,
                    NonTeachingCount = 10,
                    OtherPersonnelCount = 8,
                    ClassroomsCount = 38,
                    Facilities = "Technical-Vocational Workshops, Chemistry Lab, Audio-Visual Center",
                    Programs = "Senior High School Tracks (STEM, HUMSS, TVL-ICT)",
                    Classification = "Public Secondary High School",
                    SpecialCurricular = "Special Program in the Arts (SPA), Sports Academy"
                },
                new DistrictSchool
                {
                    SchoolId = "101929",
                    Name = "Flores Elementary School",
                    Level = "Elementary",
                    Zone = "Cluster 2",
                    Principal = "Mrs. Elena Ramos, Master Teacher II / TIC",
                    Contact = "(075) 555-0322",
                    Motto = "Every Child a Reader, Every Child a Star",
                    Bio = "Serving young learners with compassionate guidance and foundational literacy programs.",
                    Status = "Operational",
                    Address = "Brgy. Flores, Umingan, Pangasinan",
                    GradeLevels = "Kinder to Grade 6",
                    TotalEnrollment = 340,
                    TeachingCount = 14,
                    NonTeachingCount = 2,
                    OtherPersonnelCount = 3,
                    ClassroomsCount = 12,
                    Facilities = "School Garden (Gulayan sa Paaralan), Playground, Reading Corner",
                    Programs = "Catch-up Fridays, Early Language Literacy",
                    Classification = "Public Elementary School",
                    SpecialCurricular = "Scouting, Math Olympiad"
                }
            );
            db.SaveChanges();
        }

        // 5. Authentic Don Montano CIS Personnel (43 Personnel from Excel Database)
        if (!db.Personnel.Any())
        {
            db.Personnel.AddRange(
                // --- ELEMENTARY PERMANENT ---
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4193957", ItemNumber = "OSEC-DECSB-SP3-60051-2010",
                    FullName = "DE GUZMAN, ARMANDO VILLA", LastName = "DE GUZMAN", FirstName = "ARMANDO", MiddleName = "VILLA",
                    Position = "SCHOOL PRINCIPAL III", SalaryGrade = 21, Step = 1, AuthorizedSalary = 879636, ActualSalary = 879636,
                    DateOfOriginalAppointment = "2009-09-01", DateOfLatestAppointment = "2025-03-27", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "17 Years, 0 Months, 5 Days", Sex = "M", DateOfBirth = "1982-08-21", Age = 44,
                    TIN = "262-757-223", GsisBpNumber = "2003985878", PagIbigNumber = "1280-0118-7975", PhilHealthNumber = "05-050074597-2",
                    PermanentAddress = "Lauren, Umingan, Pangasinan", ContactNumber = "09171148527", EmailAddress = "armando.deguzman100@deped.gov.ph",
                    FacebookName = "Armando Villa De Guzman", PersonnelType = "Non-Teaching", Department = "Elementary", GradeAssignment = "School Head"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4112950", ItemNumber = "OSEC-DECSB-MTCHR2-60031-2025",
                    FullName = "RAMOS, MARILOU CADA", LastName = "RAMOS", FirstName = "MARILOU", MiddleName = "CADA",
                    Position = "MASTER TEACHER II", SalaryGrade = 19, Step = 1, AuthorizedSalary = 709836, ActualSalary = 709836,
                    DateOfOriginalAppointment = "1991-06-13", DateOfLatestAppointment = "2025-06-16", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "PBET", YearsInService = "35 Years, 2 Months, 24 Days", Sex = "F", DateOfBirth = "1963-06-04", Age = 63,
                    TIN = "184-910-664", GsisBpNumber = "2002751337", PagIbigNumber = "1280-0046-1533", PhilHealthNumber = "05-000482934-7",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09455415399", EmailAddress = "marilou.ramos009@deped.gov.ph",
                    FacebookName = "Marilou Cada Ramos", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 4", SectionAssignment = "Gad"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4121122", ItemNumber = "OSEC-DECSB-TCH3-60244-2011",
                    FullName = "FORTUNATO, ARTEMIO JR. FERNANDEZ", LastName = "FORTUNATO", FirstName = "ARTEMIO JR.", MiddleName = "FERNANDEZ",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 4, AuthorizedSalary = 433500, ActualSalary = 443028,
                    DateOfOriginalAppointment = "1999-08-18", DateOfLatestAppointment = "2017-05-01", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "RA 7886", YearsInService = "27 Years, 0 Months, 19 Days", Sex = "M", DateOfBirth = "1968-07-28", Age = 58,
                    TIN = "922-116-688", GsisBpNumber = "2002749597", PagIbigNumber = "1280-0049-1997", PhilHealthNumber = "05-000069712-2",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09514431289", EmailAddress = "artemio.fortunatojr@deped.gov.ph",
                    FacebookName = "Artemio Fortunato, Jr.", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Relieving Teacher"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4191780", ItemNumber = "OSEC-DECSB-TCH3-61291-2014",
                    FullName = "FORTUNATO, JESSIEFEL MAUYAO", LastName = "FORTUNATO", FirstName = "JESSIEFEL", MiddleName = "MAUYAO",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 4, AuthorizedSalary = 433500, ActualSalary = 443028,
                    DateOfOriginalAppointment = "2008-02-01", DateOfLatestAppointment = "2015-01-19", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "18 Years, 7 Months, 5 Days", Sex = "F", DateOfBirth = "1981-08-28", Age = 45,
                    TIN = "238-566-984", GsisBpNumber = "2003943807", PagIbigNumber = "1280-0063-4414", PhilHealthNumber = "07-050432141-8",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09605563215", EmailAddress = "jessiefel.fortunato001@deped.gov.ph",
                    FacebookName = "Jessiefel Mauyao Fortunato", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 3", SectionAssignment = "Naphtal"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4192779", ItemNumber = "OSEC-DECSB-TCH3-60998-2016",
                    FullName = "BISARES, LORIDEL FORTUNATO", LastName = "BISARES", FirstName = "LORIDEL", MiddleName = "FORTUNATO",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 4, AuthorizedSalary = 433500, ActualSalary = 443028,
                    DateOfOriginalAppointment = "2008-10-23", DateOfLatestAppointment = "2016-07-01", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "17 Years, 10 Months, 14 Days", Sex = "F", DateOfBirth = "1975-03-09", Age = 51,
                    TIN = "270-165-947", GsisBpNumber = "2003965490", PagIbigNumber = "1211-5326-3806", PhilHealthNumber = "07-050504057-9",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09305739746", EmailAddress = "loridel.bisares001@deped.gov.ph",
                    FacebookName = "Loridel Fortunato Bisares", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 2", SectionAssignment = "Judah"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4195849", ItemNumber = "OSEC-DECSB-TCH3-60150-2023",
                    FullName = "FERNANDEZ, HAIZALYN MON", LastName = "FERNANDEZ", FirstName = "HAIZALYN", MiddleName = "MON",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 2, AuthorizedSalary = 433500, ActualSalary = 435396,
                    DateOfOriginalAppointment = "2011-06-06", DateOfLatestAppointment = "2023-04-17", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "15 Years, 3 Months, 0 Days", Sex = "F", DateOfBirth = "1987-10-15", Age = 38,
                    TIN = "410-346-568", GsisBpNumber = "2004889407", PagIbigNumber = "1211-4943-0540", PhilHealthNumber = "05-050134174-3",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09685154250", EmailAddress = "haizalyn.fernandez@deped.gov.ph",
                    FacebookName = "Haizalyn Fernandez", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 1", SectionAssignment = "Simeon"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4197055", ItemNumber = "OSEC-DECSB-TCH3-61004-2016",
                    FullName = "LAGULA, SHIELA FE ARES", LastName = "LAGULA", FirstName = "SHIELA FE", MiddleName = "ARES",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 4, AuthorizedSalary = 433500, ActualSalary = 443028,
                    DateOfOriginalAppointment = "2011-12-12", DateOfLatestAppointment = "2016-07-01", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "14 Years, 8 Months, 25 Days", Sex = "F", DateOfBirth = "1988-02-28", Age = 38,
                    TIN = "301-943-056", GsisBpNumber = "2004174597", PagIbigNumber = "1211-4931-0368", PhilHealthNumber = "21-050157695-0",
                    PermanentAddress = "Nancalabasaan, Umingan, Pangasinan", ContactNumber = "09190952787", EmailAddress = "shielafe.lagula@deped.gov.ph",
                    FacebookName = "Shiela Fe Lagula", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 5", SectionAssignment = "Zebulun"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4197360", ItemNumber = "OSEC-DECSB-TCH3-60254-2015",
                    FullName = "CAOAGAS, MARIVIC ETRATA", LastName = "CAOAGAS", FirstName = "MARIVIC", MiddleName = "ETRATA",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 4, AuthorizedSalary = 433500, ActualSalary = 443028,
                    DateOfOriginalAppointment = "2012-01-30", DateOfLatestAppointment = "2015-07-01", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "14 Years, 7 Months, 7 Days", Sex = "F", DateOfBirth = "1976-08-28", Age = 50,
                    TIN = "420-516-219", GsisBpNumber = "2004188008", PagIbigNumber = "1210-8543-0832", PhilHealthNumber = "05-000088838-6",
                    PermanentAddress = "Caurdanetaan, Umingan, Pangasinan", ContactNumber = "09605563218", EmailAddress = "marivic.caoagas@deped.gov.ph",
                    FacebookName = "Marivic Etrata Caoagas", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Kinder"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4198299", ItemNumber = "OSEC-DECSB-TCH3-61032-2020",
                    FullName = "DOMINGO, RODIL JAVIER", LastName = "DOMINGO", FirstName = "RODIL", MiddleName = "JAVIER",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 2, AuthorizedSalary = 433500, ActualSalary = 435396,
                    DateOfOriginalAppointment = "2012-09-25", DateOfLatestAppointment = "2020-11-03", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "13 Years, 11 Months, 12 Days", Sex = "M", DateOfBirth = "1982-05-12", Age = 44,
                    TIN = "941-890-657", GsisBpNumber = "2004233569", PagIbigNumber = "1280-0072-9164", PhilHealthNumber = "05-050083599-8",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09208053209", EmailAddress = "rodil.domingo@deped.gov.ph",
                    FacebookName = "Rodil Domingo", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 6", SectionAssignment = "Benjamin"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4202345", ItemNumber = "OSEC-DECSB-TCH3-61786-2022",
                    FullName = "ETCHORE, JEPRIE TAASIN", LastName = "ETCHORE", FirstName = "JEPRIE", MiddleName = "TAASIN",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 2, AuthorizedSalary = 433500, ActualSalary = 435396,
                    DateOfOriginalAppointment = "2014-05-20", DateOfLatestAppointment = "2022-12-16", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "12 Years, 3 Months, 17 Days", Sex = "M", DateOfBirth = "1987-09-19", Age = 38,
                    TIN = "281-484-762", GsisBpNumber = "2004546359", PagIbigNumber = "1211-3028-4045", PhilHealthNumber = "05-050140792-2",
                    PermanentAddress = "Lawak, Tayug, Pangasinan", ContactNumber = "09605563223", EmailAddress = "jeprie.etchorie@deped.gov.ph",
                    FacebookName = "Etchore Jeprie Taasin", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 5", SectionAssignment = "Issachar"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4205088", ItemNumber = "OSEC-DECSB-TCH3-61125-2023",
                    FullName = "BEMBO, MARY ANN CARIZAL", LastName = "BEMBO", FirstName = "MARY ANN", MiddleName = "CARIZAL",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 1, AuthorizedSalary = 433500, ActualSalary = 433500,
                    DateOfOriginalAppointment = "2015-07-01", DateOfLatestAppointment = "2023-12-18", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "11 Years, 2 Months, 5 Days", Sex = "F", DateOfBirth = "1976-05-04", Age = 50,
                    TIN = "431-342-803", GsisBpNumber = "2004747794", PagIbigNumber = "1210-1266-9918", PhilHealthNumber = "05-050189809-8",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09661430384", EmailAddress = "maryann.bembo@deped.gov.ph",
                    FacebookName = "Mary Ann Bembo", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 2", SectionAssignment = "Levi"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4218197", ItemNumber = "OSEC-DECSB-TCH3-62745-2022",
                    FullName = "OCASION, CLOUDINE DOMINGO", LastName = "OCASION", FirstName = "CLOUDINE", MiddleName = "DOMINGO",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 2, AuthorizedSalary = 433500, ActualSalary = 435396,
                    DateOfOriginalAppointment = "2018-05-28", DateOfLatestAppointment = "2022-12-16", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "8 Years, 3 Months, 9 Days", Sex = "F", DateOfBirth = "1994-05-08", Age = 32,
                    TIN = "468-887-122", GsisBpNumber = "2005399733", PagIbigNumber = "1211-4409-1348", PhilHealthNumber = "05-050266423-6",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09685154258", EmailAddress = "cloudine.domingo@deped.gov.ph",
                    FacebookName = "Cloud Domingo Ocasion", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 1", SectionAssignment = "Reuben"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4222945", ItemNumber = "OSEC-DECSB-TCH3-60998-2025",
                    FullName = "JAVIER, LIEZEL CAMILLE CASIO", LastName = "JAVIER", FirstName = "LIEZEL CAMILLE", MiddleName = "CASIO",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 1, AuthorizedSalary = 433500, ActualSalary = 433500,
                    DateOfOriginalAppointment = "2019-08-20", DateOfLatestAppointment = "2025-06-24", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "7 Years, 0 Months, 17 Days", Sex = "F", DateOfBirth = "1997-05-14", Age = 29,
                    TIN = "753-314-775", GsisBpNumber = "2005669591", PagIbigNumber = "1212-3228-9844", PhilHealthNumber = "52-51989248-0",
                    PermanentAddress = "Maseil-seil, Umingan, Pangasinan", ContactNumber = "09266669256", EmailAddress = "liezelcamille.javier@deped.gov.ph",
                    FacebookName = "Liezel Camille Javier", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 7", SectionAssignment = "Matthew"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4243411", ItemNumber = "OSEC-DECSB-TCH3-61018-2025",
                    FullName = "PAMANDANAN, ROSELLE FONG", LastName = "PAMANDANAN", FirstName = "ROSELLE", MiddleName = "FONG",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 1, AuthorizedSalary = 433500, ActualSalary = 433500,
                    DateOfOriginalAppointment = "2024-03-05", DateOfLatestAppointment = "2025-06-16", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "2 Years, 6 Months, 1 Days", Sex = "F", DateOfBirth = "1998-06-02", Age = 28,
                    TIN = "769-881-372", GsisBpNumber = "2006446571", PagIbigNumber = "1212-3694-8054", PhilHealthNumber = "05-252683233-7",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09707736847", EmailAddress = "roselle.fong@deped.gov.ph",
                    FacebookName = "Roselle Fong - Pamandaan", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 7", SectionAssignment = "Andrew"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4248584", ItemNumber = "OSEC-DECSB-TCH1-60311-2024",
                    FullName = "CARIÑO, WILLYN JOY SIBAYAN", LastName = "CARIÑO", FirstName = "WILLYN JOY", MiddleName = "SIBAYAN",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2025-09-22", DateOfLatestAppointment = "2025-09-22", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "0 Years, 11 Months, 15 Days", Sex = "F", DateOfBirth = "1997-11-22", Age = 28,
                    TIN = "640-804-511", GsisBpNumber = "2006758794", PagIbigNumber = "1213-1151-0690", PhilHealthNumber = "05-253469452-0",
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09156941928", EmailAddress = "willynjoy.carino@deped.gov.ph",
                    FacebookName = "Willyn Joy Sibayan Carino", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 3", SectionAssignment = "Dan"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4249771", ItemNumber = "OSEC-DECSB-TCH1-60078-2016",
                    FullName = "DINGLE, MICHELLE JALLORINA", LastName = "DINGLE", FirstName = "MICHELLE", MiddleName = "JALLORINA",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2026-02-16", DateOfLatestAppointment = "2026-02-16", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "0 Years, 6 Months, 21 Days", Sex = "F", DateOfBirth = "1995-09-25", Age = 30,
                    TIN = "748-414-488", GsisBpNumber = "2006816433", PagIbigNumber = "", PhilHealthNumber = "02-252160197-7",
                    PermanentAddress = "Barat, Umingan, Pangasinan", ContactNumber = "09452442859", EmailAddress = "michelle.dingle@deped.gov.ph",
                    FacebookName = "Michelle Indefenso Jallorina - Dingle", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 4", SectionAssignment = "Asher"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "", ItemNumber = "OSEC-DECSB-TCH1-60089-2006",
                    FullName = "SOBREMONTE, MIA MEGUIZO", LastName = "SOBREMONTE", FirstName = "MIA", MiddleName = "MEGUIZO",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2026-08-11", DateOfLatestAppointment = "2026-08-11", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "0 Years, 0 Months, 26 Days", Sex = "F", DateOfBirth = "1998-05-28", Age = 28,
                    TIN = "380-993-783", GsisBpNumber = "", PagIbigNumber = "1213-0056-4175", PhilHealthNumber = "05-025896176-2",
                    PermanentAddress = "Carosalesan, Umingan, Pangasinan", ContactNumber = "09922607476", EmailAddress = "mia.sobremonte@deped.gov.ph",
                    FacebookName = "Mia Sobremonte", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Teacher I"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4239859", ItemNumber = "OSEC-DECSB-ADOF2-60804-2022",
                    FullName = "LORENZO, ERIKA MAY AGCAYAB", LastName = "LORENZO", FirstName = "ERIKA MAY", MiddleName = "AGCAYAB",
                    Position = "ADMINISTRATIVE OFFICER II", SalaryGrade = 11, Step = 2, AuthorizedSalary = 380460, ActualSalary = 381840,
                    DateOfOriginalAppointment = "2023-01-05", DateOfLatestAppointment = "2023-01-05", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "CS PROF", YearsInService = "3 Years, 8 Months, 1 Days", Sex = "F", DateOfBirth = "2000-05-13", Age = 26,
                    TIN = "620-471-587", GsisBpNumber = "2006217551", PagIbigNumber = "1213-0982-9320", PhilHealthNumber = "05-251980209-0",
                    PermanentAddress = "Poblacion West, Umingan, Pangasinan", ContactNumber = "09670253785", EmailAddress = "erikamae.lorenzo@deped.gov.ph",
                    FacebookName = "Erika Lorenzo", PersonnelType = "Non-Teaching", Department = "Administrative", GradeAssignment = "Administrative Officer"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4242213", ItemNumber = "OSEC-DECSB-PDO1-60128-2023",
                    FullName = "MUPAS, RONALD SAMBO", LastName = "MUPAS", FirstName = "RONALD", MiddleName = "SAMBO",
                    Position = "PROJECT DEVELOPMENT OFFICER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2023-11-14", DateOfLatestAppointment = "2023-11-14", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "EE", YearsInService = "2 Years, 9 Months, 23 Days", Sex = "M", DateOfBirth = "1987-06-06", Age = 39,
                    TIN = "269-985-792", GsisBpNumber = "2006399261", PagIbigNumber = "1210-4726-0787", PhilHealthNumber = "05-025199406-1",
                    PermanentAddress = "Lauren, Umingan, Pangasinan", ContactNumber = "09478273956", EmailAddress = "ronald.mupas@deped.gov.ph",
                    FacebookName = "Ronald Mupas", PersonnelType = "Non-Teaching", Department = "Administrative", GradeAssignment = "Project Development"
                },

                // --- JUNIOR HIGH SCHOOL PERMANENT ---
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4246187", ItemNumber = "OSEC-DECSB-TCH1-60381-2024",
                    FullName = "NOCASA, ANGEL MAE FRANCISCO", LastName = "NOCASA", FirstName = "ANGEL MAE", MiddleName = "FRANCISCO",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2024-09-11", DateOfLatestAppointment = "2024-09-11", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "1 Years, 11 Months, 26 Days", Sex = "F", DateOfBirth = "1999-07-25", Age = 27,
                    TIN = "640-609-750", GsisBpNumber = "2006542317", PagIbigNumber = "1213-5194-2796", PhilHealthNumber = "05-25631598-7",
                    PermanentAddress = "Abot Molina, Umingan, Pangasinan", ContactNumber = "09662678731", EmailAddress = "angelmae.nocasa@deped.gov.ph",
                    FacebookName = "Angel Mae Nocasa", PersonnelType = "Teaching", Department = "JHS", GradeAssignment = "Grade 8", SectionAssignment = "John"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4248636", ItemNumber = "OSEC-DECSB-TCH1-60414-2025",
                    FullName = "LASTIMA, RODNEY", LastName = "LASTIMA", FirstName = "RODNEY", MiddleName = "",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2025-09-19", DateOfLatestAppointment = "2025-09-19", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "0 Years, 11 Months, 18 Days", Sex = "M", DateOfBirth = "2000-07-25", Age = 26,
                    TIN = "645-054-211", GsisBpNumber = "", PagIbigNumber = "1213-2544-1126", PhilHealthNumber = "21-025912820-4",
                    PermanentAddress = "Diket, Umingan, Pangasinan", ContactNumber = "09362908976", EmailAddress = "rodney.lastima@deped.gov.ph",
                    FacebookName = "Rodney Lastima", PersonnelType = "Teaching", Department = "JHS", GradeAssignment = "Grade 9", SectionAssignment = "Philip"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "", ItemNumber = "OSEC-DECSB-TCH1-60399-2026",
                    FullName = "CORPUZ, MA. LORAINNE MIRA", LastName = "CORPUZ", FirstName = "MA. LORAINNE", MiddleName = "MIRA",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, AuthorizedSalary = 380460, ActualSalary = 380460,
                    DateOfOriginalAppointment = "2026-07-09", DateOfLatestAppointment = "2026-07-09", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "0 Years, 1 Months, 28 Days", Sex = "F", DateOfBirth = "1999-11-29", Age = 26,
                    TIN = "782-377-894", GsisBpNumber = "", PagIbigNumber = "1213-0494-7585", PhilHealthNumber = "05-251984934-8",
                    PermanentAddress = "Poblacion West, Umingan, Pangasinan", ContactNumber = "09196279254", EmailAddress = "malorainne.corpuz@deped.gov.ph",
                    FacebookName = "Malorainne Corpuz", PersonnelType = "Teaching", Department = "JHS", GradeAssignment = "Teacher I"
                },

                // --- ALTERNATIVE LEARNING SYSTEM (ALS) ---
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4218204", ItemNumber = "OSEC-DECSB-TCH3-60595-2013",
                    FullName = "PACHECO, DONALD LAYOS", LastName = "PACHECO", FirstName = "DONALD", MiddleName = "LAYOS",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 2, AuthorizedSalary = 433500, ActualSalary = 435396,
                    DateOfOriginalAppointment = "2018-05-28", DateOfLatestAppointment = "2022-06-13", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "8 Years, 3 Months, 9 Days", Sex = "M", DateOfBirth = "1975-08-21", Age = 51,
                    TIN = "460-835-407", GsisBpNumber = "2005399802", PagIbigNumber = "1212-2790-6636", PhilHealthNumber = "05-200730453-6",
                    PermanentAddress = "San Vicente West, Asingan, Pangasinan", ContactNumber = "09912396278", EmailAddress = "donald.pacheco001@deped.gov.ph",
                    FacebookName = "Donald Pacheco", PersonnelType = "Teaching", Department = "ALS", GradeAssignment = "ALS"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4221134", ItemNumber = "OSEC-DECSB-TCH3-60084-2024",
                    FullName = "PERALTA, LIBERTY ARQUINES", LastName = "PERALTA", FirstName = "LIBERTY", MiddleName = "ARQUINES",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 1, AuthorizedSalary = 433500, ActualSalary = 433500,
                    DateOfOriginalAppointment = "2019-01-03", DateOfLatestAppointment = "2024-08-16", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "7 Years, 8 Months, 3 Days", Sex = "F", DateOfBirth = "1982-06-28", Age = 44,
                    TIN = "303-785-844", GsisBpNumber = "2005527096", PagIbigNumber = "1210-5481-2900", PhilHealthNumber = "19-090367512-1",
                    PermanentAddress = "Caurdanetaan, Umingan, Pangasinan", ContactNumber = "09569302642", EmailAddress = "liberty.peralta@deped.gov.ph",
                    FacebookName = "Liberty Peralta", PersonnelType = "Teaching", Department = "ALS", GradeAssignment = "ALS"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4234151", ItemNumber = "OSEC-DECSB-TCH3-61019-2016",
                    FullName = "GALLEGUEZ, CHRISTOPHER ESCORPIZO", LastName = "GALLEGUEZ", FirstName = "CHRISTOPHER", MiddleName = "ESCORPIZO",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 1, AuthorizedSalary = 433500, ActualSalary = 433500,
                    DateOfOriginalAppointment = "2020-07-14", DateOfLatestAppointment = "2024-10-01", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "6 Years, 1 Months, 23 Days", Sex = "M", DateOfBirth = "1993-12-20", Age = 32,
                    TIN = "321-050-426", GsisBpNumber = "2005790899", PagIbigNumber = "1211-2395-2641", PhilHealthNumber = "05-050249896-4",
                    PermanentAddress = "Cabatuan, Umingan, Pangasinan", ContactNumber = "09460216078", EmailAddress = "christopher.galleguez@deped.gov.ph",
                    FacebookName = "Christhoper Galleguez", PersonnelType = "Teaching", Department = "ALS", GradeAssignment = "ALS"
                },

                // --- DIVISION PERSONNEL STATIONED ---
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4107855", ItemNumber = "OSEC-DECSB-PSDS-60042-2015",
                    FullName = "BALIGNASAY, RUBY ALMONTE", LastName = "BALIGNASAY", FirstName = "RUBY", MiddleName = "ALMONTE",
                    Position = "PUBLIC SCHOOLS DISTRICT SUPERVISOR", SalaryGrade = 22, Step = 4, AuthorizedSalary = 981552, ActualSalary = 1024272,
                    DateOfOriginalAppointment = "1989-08-15", DateOfLatestAppointment = "2015-03-18", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "37 Years, 0 Months, 22 Days", Sex = "F", DateOfBirth = "1967-03-21", Age = 59,
                    TIN = "", GsisBpNumber = "2002754156", PagIbigNumber = "", PhilHealthNumber = "",
                    PermanentAddress = "Poblacion East, Umingan, Pangasinan", ContactNumber = "09478926034", EmailAddress = "ruby.balignasay001@deped.gov.ph",
                    FacebookName = "Ruby Balignasay", PersonnelType = "Non-Teaching", Department = "Division"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4241310", ItemNumber = "OSEC-DECSB-DENT2-60110-1998",
                    FullName = "MALAPIT, CHRISTINE MAE PAZ", LastName = "MALAPIT", FirstName = "CHRISTINE MAE", MiddleName = "PAZ",
                    Position = "DENTIST II", SalaryGrade = 17, Step = 2, AuthorizedSalary = 594744, ActualSalary = 600792,
                    DateOfOriginalAppointment = "2023-06-09", DateOfLatestAppointment = "2023-06-09", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "3 Years, 2 Months, 28 Days", Sex = "F", DateOfBirth = "1992-06-02", Age = 34,
                    TIN = "489-367-639", GsisBpNumber = "2005169245", PagIbigNumber = "1211-8518-7093", PhilHealthNumber = "05-201543751-0",
                    PermanentAddress = "Poblacion, Binalonan, Pangasinan", ContactNumber = "09165369886", EmailAddress = "christinemae.malapit@deped.gov.ph",
                    FacebookName = "Christine Mae Malapit", PersonnelType = "Non-Teaching", Department = "Division"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4233204", ItemNumber = "OSEC-DECSB-NUR2-60199-2021",
                    FullName = "SIAHON, MARIA LIEZEL PALAGANAS", LastName = "SIAHON", FirstName = "MARIA LIEZEL", MiddleName = "PALAGANAS",
                    Position = "NURSE II", SalaryGrade = 16, Step = 2, AuthorizedSalary = 548328, ActualSalary = 553824,
                    DateOfOriginalAppointment = "2019-11-29", DateOfLatestAppointment = "2021-12-06", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "RA1080", YearsInService = "6 Years, 9 Months, 8 Days", Sex = "F", DateOfBirth = "1990-02-26", Age = 36,
                    TIN = "310-318-413", GsisBpNumber = "2005721383", PagIbigNumber = "1210-7255-9864", PhilHealthNumber = "02-025858891-7",
                    PermanentAddress = "Poblacion West, Bautista, Pangasinan", ContactNumber = "09175086707", EmailAddress = "liezelsiahon@deped.gov.ph",
                    FacebookName = "Maria Liezel Palaganas Siahon", PersonnelType = "Non-Teaching", Department = "Division"
                },

                // --- ADMINISTRATIVE DEPARTMENT ---
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4243794", ItemNumber = "OSEC-DECSB-ADAS3-60071-2017",
                    FullName = "GALLEGUEZ, EUGENE FERNANDEZ", LastName = "GALLEGUEZ", FirstName = "EUGENE", MiddleName = "FERNANDEZ",
                    Position = "ADMINISTRATIVE ASSISTANT III", SalaryGrade = 9, Step = 1, AuthorizedSalary = 291948, ActualSalary = 291948,
                    DateOfOriginalAppointment = "2024-06-18", DateOfLatestAppointment = "2024-06-18", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "CS PROF", YearsInService = "2 Years, 2 Months, 19 Days", Sex = "M", DateOfBirth = "1999-11-04", Age = 26,
                    TIN = "398-656-845", GsisBpNumber = "2006494288", PagIbigNumber = "", PhilHealthNumber = "05-251983597-5",
                    PermanentAddress = "Carayungan Sur, Umingan, Pangasinan", ContactNumber = "09662678130", EmailAddress = "galleguez.eugene271@gmail.com",
                    FacebookName = "Eugene Galleguez", PersonnelType = "Non-Teaching", Department = "Administrative"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4243793", ItemNumber = "OSEC-DECSB-ADAS3-60098-2017",
                    FullName = "CABULOY, JAN REYVIN BACCAY", LastName = "CABULOY", FirstName = "JAN REYVIN", MiddleName = "BACCAY",
                    Position = "ADMINISTRATIVE ASSISTANT III", SalaryGrade = 9, Step = 1, AuthorizedSalary = 291948, ActualSalary = 291948,
                    DateOfOriginalAppointment = "2024-06-18", DateOfLatestAppointment = "2024-06-18", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "CS PROF", YearsInService = "2 Years, 2 Months, 19 Days", Sex = "M", DateOfBirth = "1998-02-09", Age = 28,
                    TIN = "765-762-310", GsisBpNumber = "2006494288", PagIbigNumber = "1212-2378-8498", PhilHealthNumber = "05-251988055-5",
                    PermanentAddress = "Nancalabasaan, Umingan, Pangasinan", ContactNumber = "09562712893", EmailAddress = "janreyvin.cabuloy@deped.gov.ph",
                    FacebookName = "Jan Reyvin Cabuloy", PersonnelType = "Non-Teaching", Department = "Administrative"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "", ItemNumber = "OSEC-DECSB-ADAS3-60070-2017",
                    FullName = "LORENZO, MARIA DAPNEY AGCAYAB", LastName = "LORENZO", FirstName = "MARIA DAPNEY", MiddleName = "AGCAYAB",
                    Position = "ADMINISTRATIVE ASSISTANT III", SalaryGrade = 9, Step = 1, AuthorizedSalary = 291948, ActualSalary = 291948,
                    DateOfOriginalAppointment = "2026-07-01", DateOfLatestAppointment = "2026-07-01", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "CS PROF", YearsInService = "0 Years, 2 Months, 5 Days", Sex = "F", DateOfBirth = "1991-10-22", Age = 34,
                    TIN = "312-718-932", GsisBpNumber = "", PagIbigNumber = "1211-1646-7799", PhilHealthNumber = "05-201385062-3",
                    PermanentAddress = "Poblacion West, Umingan, Pangasinan", ContactNumber = "09297882159", EmailAddress = "mariadapney.lorenzo@deped.gv.ph",
                    FacebookName = "Dapney Lorenzo", PersonnelType = "Non-Teaching", Department = "Administrative"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4221417", ItemNumber = "OSEC-DECSB-ADAS2-60115-2017",
                    FullName = "OBINA, LYNETTE DE LEON", LastName = "OBINA", FirstName = "LYNETTE DE", MiddleName = "LEON",
                    Position = "ADMINISTRATIVE ASSISTANT II", SalaryGrade = 8, Step = 1, AuthorizedSalary = 269088, ActualSalary = 269088,
                    DateOfOriginalAppointment = "2019-03-27", DateOfLatestAppointment = "2023-12-18", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "CS SUB PROF", YearsInService = "7 Years, 5 Months, 10 Days", Sex = "F", DateOfBirth = "1963-07-05", Age = 63,
                    TIN = "173-520-533", GsisBpNumber = "1001264740", PagIbigNumber = "1212-3393-1595", PhilHealthNumber = "19-025998802-4",
                    PermanentAddress = "Capas, Umingan, Pangasinan", ContactNumber = "09055143357", EmailAddress = "lynette.obina@deped.govph",
                    FacebookName = "Lynette De Leon Obina", PersonnelType = "Non-Teaching", Department = "Administrative"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "4246583", ItemNumber = "OSEC-DECSB-ADAS2-60092-2017",
                    FullName = "ALMONTE, MASTER CHRISTTER ILAGAN", LastName = "ALMONTE", FirstName = "MASTER CHRISTTER", MiddleName = "ILAGAN",
                    Position = "ADMINISTRATIVE ASSISTANT II", SalaryGrade = 8, Step = 1, AuthorizedSalary = 269088, ActualSalary = 269088,
                    DateOfOriginalAppointment = "2024-10-29", DateOfLatestAppointment = "2024-10-29", EmploymentStatus = "Permanent",
                    CivilServiceEligibility = "LET", YearsInService = "1 Years, 10 Months, 8 Days", Sex = "M", DateOfBirth = "1982-07-27", Age = 44,
                    TIN = "608-711-197", GsisBpNumber = "2006562803", PagIbigNumber = "", PhilHealthNumber = "05-025954025-6",
                    PermanentAddress = "Poblacion East, Umingan, Pangasinan", ContactNumber = "09667548538", EmailAddress = "masterchristter.almonte@deped.gov.ph",
                    FacebookName = "Almonte Master Christter", PersonnelType = "Non-Teaching", Department = "Administrative"
                },

                // --- SUBSTITUTE / LSB / CONTRACT OF SERVICE / UTILITY ---
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "LSB-01", ItemNumber = "N/A",
                    FullName = "SUITOS, MYRA DOLLENTE", LastName = "SUITOS", FirstName = "MYRA", MiddleName = "DOLLENTE",
                    Position = "LSB Teacher", MonthlySalary = 11000, DateOfOriginalAppointment = "2025-07-01", DateOfLatestAppointment = "2026-12-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "LET", YearsInService = "1 Years, 2 Months, 5 Days",
                    Sex = "F", DateOfBirth = "1999-02-16", Age = 27, TIN = "660-117-644", PagIbigNumber = "1213-1068-4760", PhilHealthNumber = "05-025809268-3",
                    PermanentAddress = "Poblacion West, Umingan, Pangasinan", ContactNumber = "09467342684", EmailAddress = "suitosmyra@gmail.com",
                    FacebookName = "Myra Dollente Suitos", PersonnelType = "Teaching", Department = "Other/LSB", GradeAssignment = "LSB - Subject Teacher JHS"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "LSB-02", ItemNumber = "N/A",
                    FullName = "SEMELLA, JHAIRA GIA CASTRO", LastName = "SEMELLA", FirstName = "JHAIRA GIA", MiddleName = "CASTRO",
                    Position = "LSB Teacher", MonthlySalary = 11000, DateOfOriginalAppointment = "2026-03-01", DateOfLatestAppointment = "2027-03-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "LET", YearsInService = "0 Years, 6 Months, 5 Days",
                    Sex = "F", DateOfBirth = "2003-11-09", Age = 22,
                    PermanentAddress = "Don Montano, Umingan, Pangasinan", ContactNumber = "09519517736", EmailAddress = "sjhairagia@gmail.com",
                    FacebookName = "Jhaira Gia", PersonnelType = "Teaching", Department = "Other/LSB", GradeAssignment = "LSB - Subject Teacher JHS"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "LSB-03", ItemNumber = "N/A",
                    FullName = "CASEM, LEANDRA RASALAN", LastName = "CASEM", FirstName = "LEANDRA", MiddleName = "RASALAN",
                    Position = "LSB Teacher", MonthlySalary = 11000, DateOfOriginalAppointment = "2026-06-01", DateOfLatestAppointment = "2027-03-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "LET", YearsInService = "0 Years, 3 Months, 5 Days",
                    Sex = "F", DateOfBirth = "1999-08-27", Age = 27, TIN = "513-519-333",
                    PermanentAddress = "Maseil-seil, Umingan, Pangasinan", ContactNumber = "09912404750", EmailAddress = "leandracasem@gmail.com",
                    FacebookName = "Leandra Rasalan Casem", PersonnelType = "Teaching", Department = "Other/LSB", GradeAssignment = "LSB - Subject Teacher JHS"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "LSB-04", ItemNumber = "N/A",
                    FullName = "GUICO, DONNA FULGOSINO", LastName = "GUICO", FirstName = "DONNA", MiddleName = "FULGOSINO",
                    Position = "LSB Teacher", MonthlySalary = 11000, DateOfOriginalAppointment = "2026-06-01", DateOfLatestAppointment = "2027-03-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "LET", YearsInService = "0 Years, 3 Months, 5 Days",
                    Sex = "F", DateOfBirth = "1989-10-14", Age = 36, TIN = "756-253-776", PhilHealthNumber = "07-050859183-5",
                    PermanentAddress = "Annam, Umingan, Pangasinan", ContactNumber = "09537014164", EmailAddress = "donnacfulgosina14@gmail.com",
                    FacebookName = "Donna Fulgosino Guico", PersonnelType = "Teaching", Department = "Other/LSB", GradeAssignment = "LSB - Subject Teacher JHS"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "GIP-01", ItemNumber = "N/A",
                    FullName = "LORENZO, SERENA AGCAYAB", LastName = "LORENZO", FirstName = "SERENA", MiddleName = "AGCAYAB",
                    Position = "GIP Intern", MonthlySalary = 10100, DateOfOriginalAppointment = "2026-03-18", DateOfLatestAppointment = "2026-09-20",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "PD 907", YearsInService = "0 Years, 5 Months, 19 Days",
                    Sex = "F", DateOfBirth = "2003-11-14", Age = 22, TIN = "695-100-259", PagIbigNumber = "1213-7779-6532", PhilHealthNumber = "05-251980210-4",
                    PermanentAddress = "Poblacion West, Umingan, Pangasinan", ContactNumber = "09275226807", EmailAddress = "lorenzoserena014@gmail.com",
                    FacebookName = "Serena Lorenzo", PersonnelType = "Non-Teaching", Department = "Other/LSB"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "JO-01", ItemNumber = "N/A",
                    FullName = "CORPUZ, JOANAH LEE PABLO", LastName = "CORPUZ", FirstName = "JOANAH LEE", MiddleName = "PABLO",
                    Position = "Admin Assistant", MonthlySalary = 11000, DateOfOriginalAppointment = "2026-07-01", DateOfLatestAppointment = "2027-03-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "PD 907", YearsInService = "0 Years, 2 Months, 5 Days",
                    Sex = "F", DateOfBirth = "2004-07-29", Age = 22,
                    PermanentAddress = "Poblacion West, Umingan, Pangasinan", ContactNumber = "09171795551", EmailAddress = "anahcorpuz13@gmail.com",
                    FacebookName = "Joanah Lee Pablo Corpuz", PersonnelType = "Non-Teaching", Department = "Other/LSB"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "JO-02", ItemNumber = "N/A",
                    FullName = "OBINA, JINNA ISABEL DE LEON", LastName = "OBINA", FirstName = "JINNA ISABEL DE", MiddleName = "LEON",
                    Position = "Administrative Assistant II", MonthlySalary = 12466, DateOfOriginalAppointment = "2026-04-07", DateOfLatestAppointment = "2026-06-30",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "CSE", YearsInService = "0 Years, 4 Months, 30 Days",
                    Sex = "F", DateOfBirth = "1998-04-07", Age = 28, TIN = "399-265-864",
                    PermanentAddress = "Capaz, Umingan, Pangasinan", ContactNumber = "09307839188", EmailAddress = "iamjinnaisabel@gmail.com",
                    FacebookName = "Jessa De Leon", PersonnelType = "Non-Teaching", Department = "Other/LSB"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "SUB-01", ItemNumber = "N/A",
                    FullName = "APOLONIO, VIALUZ MINAS", LastName = "APOLONIO", FirstName = "VIALUZ", MiddleName = "MINAS",
                    Position = "Substitute Teacher", MonthlySalary = 30705, SalaryGrade = 11, Step = 1, DateOfOriginalAppointment = "2026-08-11", DateOfLatestAppointment = "2026-09-20",
                    EmploymentStatus = "Substitute", CivilServiceEligibility = "LET", YearsInService = "0 Years, 0 Months, 26 Days",
                    Sex = "F", DateOfBirth = "2000-08-14", Age = 26, PagIbigNumber = "1213-5707-5988", PhilHealthNumber = "05-025789494-8",
                    PermanentAddress = "Don Montano, Umingan, Pangsinan", ContactNumber = "09513525629", EmailAddress = "vialuzminas236@gmail.com",
                    FacebookName = "Vialuz Minas", PersonnelType = "Teaching", Department = "Other/LSB"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "JO-03", ItemNumber = "N/A",
                    FullName = "RIÑO, FIDELITO ROLEDA", LastName = "RIÑO", FirstName = "FIDELITO", MiddleName = "ROLEDA",
                    Position = "School Guard", MonthlySalary = 6000, DateOfOriginalAppointment = "2022-06-01", DateOfLatestAppointment = "2026-06-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "N/A", YearsInService = "4 Years, 3 Months, 5 Days",
                    Sex = "M", DateOfBirth = "1960-03-10", Age = 66,
                    PermanentAddress = "Don Montano, Umingan, Pangsinan", ContactNumber = "N/A", EmailAddress = "",
                    FacebookName = "Fidelito Riño", PersonnelType = "Non-Teaching", Department = "Other/LSB"
                },
                new SchoolPersonnel
                {
                    SchoolId = "502792", EmployeeNumber = "JO-04", ItemNumber = "N/A",
                    FullName = "BALIGNASAY, ALLAN SOBREPENA", LastName = "BALIGNASAY", FirstName = "ALLAN", MiddleName = "SOBREPENA",
                    Position = "Utility Worker", MonthlySalary = 6000, DateOfOriginalAppointment = "2026-01-01", DateOfLatestAppointment = "2026-06-31",
                    EmploymentStatus = "Contract of Service", CivilServiceEligibility = "N/A", YearsInService = "0 Years, 8 Months, 5 Days",
                    Sex = "M", DateOfBirth = "1974-10-18", Age = 51,
                    PermanentAddress = "Don Montano, Umingan, Pangsinan", ContactNumber = "N/A", EmailAddress = "",
                    FacebookName = "Allan Balignasay", PersonnelType = "Non-Teaching", Department = "Other/LSB"
                }
            );
            db.SaveChanges();
        }

        // 5B. Seed Isolated Baseline Personnel for Umingan Central NHS (101928) and Flores ES (101929)
        if (!db.Personnel.Any(p => p.SchoolId == "101928"))
        {
            db.Personnel.AddRange(
                new SchoolPersonnel
                {
                    SchoolId = "101928", EmployeeNumber = "101928-001", ItemNumber = "OSEC-DECSB-SP3-101928-01",
                    FullName = "SANTOS, MARIA CRUZ", LastName = "SANTOS", FirstName = "MARIA", MiddleName = "CRUZ",
                    Position = "SCHOOL PRINCIPAL III", SalaryGrade = 21, Step = 2, MonthlySalary = 67005,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "PBET / CESO", YearsInService = "22 Years",
                    Sex = "F", Age = 49, EmailAddress = "principal.umingan@deped.gov.ph", ContactNumber = "(075) 555-0211",
                    PermanentAddress = "Poblacion, Umingan, Pangasinan", PersonnelType = "Non-Teaching", Department = "Secondary", GradeAssignment = "School Head"
                },
                new SchoolPersonnel
                {
                    SchoolId = "101928", EmployeeNumber = "101928-002", ItemNumber = "OSEC-DECSB-MT1-101928-02",
                    FullName = "MENDOZA, ROBERTO REYES", LastName = "MENDOZA", FirstName = "ROBERTO", MiddleName = "REYES",
                    Position = "MASTER TEACHER I", SalaryGrade = 18, Step = 1, MonthlySalary = 49015,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "RA 1080 (LET)", YearsInService = "14 Years",
                    Sex = "M", Age = 41, EmailAddress = "roberto.mendoza.101928@deped.gov.ph", ContactNumber = "09181110202",
                    PermanentAddress = "Poblacion, Umingan, Pangasinan", PersonnelType = "Teaching", Department = "Senior High School", GradeAssignment = "Grade 12", SectionAssignment = "TVL-ICT"
                },
                new SchoolPersonnel
                {
                    SchoolId = "101928", EmployeeNumber = "101928-003", ItemNumber = "OSEC-DECSB-TCH3-101928-03",
                    FullName = "AQUINO, CLARISSA DELOS REYES", LastName = "AQUINO", FirstName = "CLARISSA", MiddleName = "DELOS REYES",
                    Position = "TEACHER III", SalaryGrade = 13, Step = 1, MonthlySalary = 34421,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "RA 1080 (LET)", YearsInService = "9 Years",
                    Sex = "F", Age = 34, EmailAddress = "clarissa.aquino.101928@deped.gov.ph", ContactNumber = "09181110203",
                    PermanentAddress = "Poblacion, Umingan, Pangasinan", PersonnelType = "Teaching", Department = "Junior High School", GradeAssignment = "Grade 8", SectionAssignment = "Narva"
                },
                new SchoolPersonnel
                {
                    SchoolId = "101928", EmployeeNumber = "101928-004", ItemNumber = "OSEC-DECSB-ADOF2-101928-04",
                    FullName = "GARCIA, PAULO LIM", LastName = "GARCIA", FirstName = "PAULO", MiddleName = "LIM",
                    Position = "ADMINISTRATIVE OFFICER II", SalaryGrade = 11, Step = 1, MonthlySalary = 30024,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "CS Professional", YearsInService = "5 Years",
                    Sex = "M", Age = 29, EmailAddress = "paulo.garcia.101928@deped.gov.ph", ContactNumber = "09181110204",
                    PermanentAddress = "Poblacion, Umingan, Pangasinan", PersonnelType = "Non-Teaching", Department = "Administrative", GradeAssignment = "Finance & LIS"
                }
            );
            db.SaveChanges();
        }

        if (!db.Personnel.Any(p => p.SchoolId == "101929"))
        {
            db.Personnel.AddRange(
                new SchoolPersonnel
                {
                    SchoolId = "101929", EmployeeNumber = "101929-001", ItemNumber = "OSEC-DECSB-MT2-101929-01",
                    FullName = "RAMOS, ELENA BAUTISTA", LastName = "RAMOS", FirstName = "ELENA", MiddleName = "BAUTISTA",
                    Position = "MASTER TEACHER II / TIC", SalaryGrade = 19, Step = 2, MonthlySalary = 54784,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "PBET", YearsInService = "21 Years",
                    Sex = "F", Age = 47, EmailAddress = "principal.flores@deped.gov.ph", ContactNumber = "(075) 555-0322",
                    PermanentAddress = "Brgy. Flores, Umingan, Pangasinan", PersonnelType = "Non-Teaching", Department = "Elementary", GradeAssignment = "School Head"
                },
                new SchoolPersonnel
                {
                    SchoolId = "101929", EmployeeNumber = "101929-002", ItemNumber = "OSEC-DECSB-TCH2-101929-02",
                    FullName = "PEREZ, GRACELING ALVAREZ", LastName = "PEREZ", FirstName = "GRACELING", MiddleName = "ALVAREZ",
                    Position = "TEACHER II", SalaryGrade = 12, Step = 1, MonthlySalary = 32245,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "RA 1080 (LET)", YearsInService = "8 Years",
                    Sex = "F", Age = 32, EmailAddress = "graceling.perez.101929@deped.gov.ph", ContactNumber = "09182220302",
                    PermanentAddress = "Brgy. Flores, Umingan, Pangasinan", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 3", SectionAssignment = "Sampaguita"
                },
                new SchoolPersonnel
                {
                    SchoolId = "101929", EmployeeNumber = "101929-003", ItemNumber = "OSEC-DECSB-TCH1-101929-03",
                    FullName = "CASTRO, MARK ANTHONY SORIANO", LastName = "CASTRO", FirstName = "MARK ANTHONY", MiddleName = "SORIANO",
                    Position = "TEACHER I", SalaryGrade = 11, Step = 1, MonthlySalary = 30024,
                    EmploymentStatus = "Permanent", CivilServiceEligibility = "RA 1080 (LET)", YearsInService = "4 Years",
                    Sex = "M", Age = 27, EmailAddress = "mark.castro.101929@deped.gov.ph", ContactNumber = "09182220303",
                    PermanentAddress = "Brgy. Flores, Umingan, Pangasinan", PersonnelType = "Teaching", Department = "Elementary", GradeAssignment = "Grade 6", SectionAssignment = "Rizal"
                }
            );
            db.SaveChanges();
        }

        // 5C. Provision Isolated School Login Credentials for Every Registered Personnel
        var allUsers = db.Users.ToList();
        var allPersonnel = db.Personnel.ToList();
        var usersAdded = false;
        foreach (var p in allPersonnel)
        {
            var fallbackHandle = string.IsNullOrWhiteSpace(p.EmployeeNumber)
                ? $"staff{p.Id}"
                : new string(p.EmployeeNumber.Where(char.IsLetterOrDigit).ToArray()).ToLower();
            var loginEmail = string.IsNullOrWhiteSpace(p.EmailAddress)
                ? $"{fallbackHandle}.{p.SchoolId}@deped.gov.ph"
                : p.EmailAddress.Trim().ToLower();

            if (string.IsNullOrWhiteSpace(p.EmailAddress))
            {
                p.EmailAddress = loginEmail;
            }

            if (!allUsers.Any(u => u.Email.Equals(loginEmail, StringComparison.OrdinalIgnoreCase) && u.SchoolId == p.SchoolId))
            {
                var user = new DepEdUser
                {
                    Email = loginEmail,
                    Password = $"deped{p.SchoolId}",
                    Role = "School Personnel",
                    SchoolId = p.SchoolId,
                    Name = p.FullName,
                    IsVerified = true
                };
                db.Users.Add(user);
                allUsers.Add(user);
                usersAdded = true;
            }
        }
        if (usersAdded || db.ChangeTracker.HasChanges())
        {
            db.SaveChanges();
        }

        // 6. Authentic Class Sections & Grade Assignments
        if (!db.ClassSections.Any())
        {
            db.ClassSections.AddRange(
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Kindergarten", SectionName = "Regular", MaleCount = 14, FemaleCount = 14, TotalCount = 28, AdviserTeacher = "Marivic E. Caoagas" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 1", SectionName = "Simeon", MaleCount = 11, FemaleCount = 15, TotalCount = 26, AdviserTeacher = "Haizalyn M. Fernandez" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 1", SectionName = "Reuben", MaleCount = 15, FemaleCount = 15, TotalCount = 30, AdviserTeacher = "Cloudine D. Ocasion" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 2", SectionName = "Judah", MaleCount = 13, FemaleCount = 9, TotalCount = 22, AdviserTeacher = "Loridel F. Bisares" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 2", SectionName = "Levi", MaleCount = 9, FemaleCount = 12, TotalCount = 21, AdviserTeacher = "Mary Ann C. Bembo" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 3", SectionName = "Dan", MaleCount = 19, FemaleCount = 13, TotalCount = 32, AdviserTeacher = "Willyn Joy S. Cariño" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 3", SectionName = "Naphtal", MaleCount = 15, FemaleCount = 16, TotalCount = 31, AdviserTeacher = "Jessiefel M. Fortunato" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 4", SectionName = "Gad", MaleCount = 11, FemaleCount = 13, TotalCount = 24, AdviserTeacher = "Marilou C. Ramos" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 4", SectionName = "Asher", MaleCount = 12, FemaleCount = 14, TotalCount = 26, AdviserTeacher = "Michelle J. Dingle" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 5", SectionName = "Issachar", MaleCount = 23, FemaleCount = 9, TotalCount = 32, AdviserTeacher = "Jeprie T. Etchore" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 5", SectionName = "Zebulun", MaleCount = 19, FemaleCount = 12, TotalCount = 31, AdviserTeacher = "Shiela Fe A. Lagula" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 6", SectionName = "Benjamin", MaleCount = 20, FemaleCount = 21, TotalCount = 41, AdviserTeacher = "Rodil J. Domingo" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 6", SectionName = "Joseph", MaleCount = 19, FemaleCount = 23, TotalCount = 42, AdviserTeacher = "Rhezel I. Gutierrez" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 7", SectionName = "Matthew", MaleCount = 15, FemaleCount = 13, TotalCount = 28, AdviserTeacher = "Liezel Camille Javier" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 7", SectionName = "Andrew", MaleCount = 15, FemaleCount = 15, TotalCount = 30, AdviserTeacher = "Roselle F. Pamandanan" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 8", SectionName = "John", MaleCount = 30, FemaleCount = 20, TotalCount = 50, AdviserTeacher = "Angel Mae F. Nocasa" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "Grade 9", SectionName = "Philip", MaleCount = 25, FemaleCount = 30, TotalCount = 55, AdviserTeacher = "Rodney Lastima" },
                new SchoolClassSection { SchoolId = "502792", SchoolYear = "SY 2026-2027", GradeLevel = "ALS", SectionName = "Community Learning Center", MaleCount = 20, FemaleCount = 13, TotalCount = 33, AdviserTeacher = "Donald L. Pacheco, Liberty A. Peralta, Christopher E. Galleguez" }
            );
            db.SaveChanges();
        }

        // 7. 5-Year Historical Enrollment Longitudinal Growth Trends
        if (!db.EnrollmentTrends.Any())
        {
            db.EnrollmentTrends.AddRange(
                new SchoolEnrollmentTrend { SchoolId = "502792", SchoolYear = "SY 2022-2023", MaleCount = 261, FemaleCount = 202, TotalCount = 463, AlsCount = 0, Notes = "Elementary status" },
                new SchoolEnrollmentTrend { SchoolId = "502792", SchoolYear = "SY 2023-2024", MaleCount = 254, FemaleCount = 201, TotalCount = 455, AlsCount = 147, Notes = "ALS program expansion" },
                new SchoolEnrollmentTrend { SchoolId = "502792", SchoolYear = "SY 2024-2025", MaleCount = 253, FemaleCount = 225, TotalCount = 478, AlsCount = 50, Notes = "Began initial Junior High School transition" },
                new SchoolEnrollmentTrend { SchoolId = "502792", SchoolYear = "SY 2025-2026", MaleCount = 276, FemaleCount = 246, TotalCount = 522, AlsCount = 16, Notes = "Full Integrated School conversion (Grades 7 & 8)" },
                new SchoolEnrollmentTrend { SchoolId = "502792", SchoolYear = "SY 2026-2027", MaleCount = 285, FemaleCount = 264, TotalCount = 549, AlsCount = 33, Notes = "Expanded to Grade 9 (582 total learners with ALS)" }
            );
            db.SaveChanges();
        }

        // 8. Personnel Movements & Transitions Log
        if (!db.PersonnelMovements.Any())
        {
            db.PersonnelMovements.AddRange(
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "CHARLITO T. GONZALES", Position = "PRINCIPAL II", MovementType = "RETIRED", NewStation = "N/A", EffectivityDate = "2025-08-12", Remarks = "Honorably Retired" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "MA. THERESA L. DRAPEZA", Position = "TEACHER II", MovementType = "TRANSFERRED", NewStation = "VILLASIS, DISTRICT II", EffectivityDate = "2025-09-15", Remarks = "Official Reassignment" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "MAGDALENA C. RUPIDO", Position = "MASTER TEACHER I", MovementType = "RETIRED", NewStation = "N/A", EffectivityDate = "2025-07-04", Remarks = "Honorably Retired" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "APPLE KATE B. SANTOS", Position = "ADMINISTRATIVE OFFICER II", MovementType = "RESIGNATION", NewStation = "N/A", EffectivityDate = "2025-11-03", Remarks = "OSEC-DECSB-ADOF2-60283-2021" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "GLORIA M. AGUILAR", Position = "TEACHER II", MovementType = "RETIRED", NewStation = "N/A", EffectivityDate = "2026-05-26", Remarks = "OSEC-DECSB-TCH2-71313-1998" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "SIMEON D. ABALOS II", Position = "TEACHER II", MovementType = "TRANSFERRED", NewStation = "LA PAZ ES / UMINGAN I", EffectivityDate = "2026-04-27", Remarks = "Official Reassignment" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "BERNADETTE G. BANGUILAN", Position = "ADAS III", MovementType = "TRANSFERRED", NewStation = "LGU UMINGAN", EffectivityDate = "2026-06-16", Remarks = "Transferred to Local Government Unit" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "RHEZEL IBAY GUTIERREZ", Position = "TEACHER V", MovementType = "TRANSFERRED", NewStation = "CAROSALESAN ES, UMINGAN II", EffectivityDate = "2026-07-29", Remarks = "Promoted to Teacher V" },
                new SchoolPersonnelMovement { SchoolId = "502792", EmployeeName = "JOHN KENNETH T. MAPILI", Position = "TEACHER II", MovementType = "TRANSFERRED", NewStation = "BARACBAC ES, UMINGAN II", EffectivityDate = "2026-08-12", Remarks = "Official Reassignment" }
            );
            db.SaveChanges();
        }

        // 9. Standard Monitoring Data
        if (!db.SchoolMonitoringRecords.Any())
        {
            db.SchoolMonitoringRecords.AddRange(
                new SchoolMonitoring { SchoolId = "502792", MaleStudents = 285, FemaleStudents = 264, AttendanceRate = 96.8, AcademicPerformance = 89.2 },
                new SchoolMonitoring { SchoolId = "101928", MaleStudents = 710, FemaleStudents = 710, AttendanceRate = 95.8, AcademicPerformance = 89.2 },
                new SchoolMonitoring { SchoolId = "101929", MaleStudents = 175, FemaleStudents = 165, AttendanceRate = 97.4, AcademicPerformance = 87.5 }
            );
            db.SaveChanges();
        }

        // 10. Sample Posts & Announcements
        if (!db.SchoolPosts.Any())
        {
            db.SchoolPosts.AddRange(
                new SchoolPost
                {
                    SchoolId = "502792",
                    ModuleType = "news",
                    Title = "Don Montano Central IS Achieves Historic Enrollment Peak of 582 Learners",
                    Description = "With the successful rollout of the Junior High School program up to Grade 9 and Alternative Learning System (ALS), Don Montano CIS welcomes 582 enrollees for School Year 2026-2027 under the leadership of Dr. Armando Villa De Guzman.",
                    CreatedAt = DateTime.UtcNow.AddDays(-2)
                },
                new SchoolPost
                {
                    SchoolId = "502792",
                    ModuleType = "announcements",
                    Title = "2nd Quarter Parent-Teacher Conference & Card Distribution",
                    Description = "Advisers of Kindergarten to Grade 9 and ALS will meet with parents and guardians this Friday at 1:30 PM in the Covered Gym.",
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                }
            );
            db.SaveChanges();
        }

        // 11. Authentic Learners Database (LIS / SF1 Masterlist)
        if (!db.Learners.Any())
        {
            db.Learners.AddRange(
                // Don Montano CIS Learners (502792)
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200001", FullName = "ABALOS, JOHN MARK RIVERA", LastName = "ABALOS", FirstName = "JOHN MARK", MiddleName = "RIVERA",
                    Sex = "Male", BirthDate = "2019-04-12", Age = 7, GradeLevel = "Grade 1", Section = "Simeon", Adviser = "FORTUNATO, ARTEMIO JR. FERNANDEZ",
                    GuardianName = "Mark Abalos", GuardianContact = "09181234567", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = true,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200002", FullName = "BANTIQUE, PRINCESS JANE CORPUZ", LastName = "BANTIQUE", FirstName = "PRINCESS JANE", MiddleName = "CORPUZ",
                    Sex = "Female", BirthDate = "2019-06-25", Age = 7, GradeLevel = "Grade 1", Section = "Simeon", Adviser = "FORTUNATO, ARTEMIO JR. FERNANDEZ",
                    GuardianName = "Jane Corpuz", GuardianContact = "09192345678", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = false,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200003", FullName = "CASTILLO, KEVIN ROY ALMONTE", LastName = "CASTILLO", FirstName = "KEVIN ROY", MiddleName = "ALMONTE",
                    Sex = "Male", BirthDate = "2018-02-18", Age = 8, GradeLevel = "Grade 2", Section = "Levi", Adviser = "CABRERA, MARISSA VELASCO",
                    GuardianName = "Roy Castillo", GuardianContact = "09203456789", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = true,
                    NutritionalStatus = "Wasted", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200004", FullName = "DE GUZMAN, ANGELICA MAE SORIANO", LastName = "DE GUZMAN", FirstName = "ANGELICA MAE", MiddleName = "SORIANO",
                    Sex = "Female", BirthDate = "2016-09-14", Age = 10, GradeLevel = "Grade 4", Section = "Gad", Adviser = "RAMOS, MARILOU CADA",
                    GuardianName = "Elena Soriano", GuardianContact = "09214567890", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = false,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200005", FullName = "ESTRADA, DANIEL KYLE DELA CRUZ", LastName = "ESTRADA", FirstName = "DANIEL KYLE", MiddleName = "DELA CRUZ",
                    Sex = "Male", BirthDate = "2014-11-03", Age = 12, GradeLevel = "Grade 6", Section = "Zebulun", Adviser = "FLORES, LEILANI CABAL",
                    GuardianName = "Daniel Estrada Sr.", GuardianContact = "09225678901", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = true,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200006", FullName = "FLORES, SOFIA MARIE VALDEZ", LastName = "FLORES", FirstName = "SOFIA MARIE", MiddleName = "VALDEZ",
                    Sex = "Female", BirthDate = "2013-05-19", Age = 13, GradeLevel = "Grade 7", Section = "Matthew", Adviser = "SABIANO, JONATHAN G",
                    GuardianName = "Maria Valdez", GuardianContact = "09236789012", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = false,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200007", FullName = "GONZALES, CHRISTIAN JOSHUA RAMOS", LastName = "GONZALES", FirstName = "CHRISTIAN JOSHUA", MiddleName = "RAMOS",
                    Sex = "Male", BirthDate = "2012-08-30", Age = 14, GradeLevel = "Grade 8", Section = "Luke", Adviser = "SUITOS, MYRA DOLLENTE",
                    GuardianName = "Joshua Gonzales", GuardianContact = "09247890123", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = true,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200008", FullName = "LORENZO, BIANCA NICOLE PASCUA", LastName = "LORENZO", FirstName = "BIANCA NICOLE", MiddleName = "PASCUA",
                    Sex = "Female", BirthDate = "2011-03-22", Age = 15, GradeLevel = "Grade 9", Section = "Philip", Adviser = "SEMELLA, JHAIRA GIA CASTRO",
                    GuardianName = "Nicole Pascua", GuardianContact = "09258901234", Address = "Don Montano, Umingan, Pangasinan", Is4PsBeneficiary = false,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                new SchoolLearner
                {
                    SchoolId = "502792", LRN = "502792200009", FullName = "MENDOZA, ROMMEL JR. AQUINO", LastName = "MENDOZA", FirstName = "ROMMEL JR.", MiddleName = "AQUINO",
                    Sex = "Male", BirthDate = "2007-01-15", Age = 19, GradeLevel = "ALS", Section = "Community Center", Adviser = "SALVADOR, JANETH RIVERA",
                    GuardianName = "Self / Rommel Mendoza", GuardianContact = "09269012345", Address = "Brgy. Don Montano, Umingan", Is4PsBeneficiary = true,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                },
                // Umingan Central NHS Sample Learner (101928)
                new SchoolLearner
                {
                    SchoolId = "101928", LRN = "101928200001", FullName = "VILLANUEVA, JAYSON MARIANO", LastName = "VILLANUEVA", FirstName = "JAYSON", MiddleName = "MARIANO",
                    Sex = "Male", BirthDate = "2010-07-11", Age = 16, GradeLevel = "Grade 10", Section = "Rizal", Adviser = "Mrs. Santos",
                    GuardianName = "Jayson Villanueva Sr.", GuardianContact = "09270123456", Address = "Poblacion, Umingan, Pangasinan", Is4PsBeneficiary = false,
                    NutritionalStatus = "Normal", EnrollmentStatus = "Enrolled", SchoolYear = "SY 2026-2027"
                }
            );
            db.SaveChanges();
        }

        // 12. School Property & Equipment Inventory (SF3 / Property Custodian)
        if (!db.InventoryItems.Any())
        {
            db.InventoryItems.AddRange(
                // Don Montano CIS Inventory
                new SchoolInventoryItem
                {
                    SchoolId = "502792", PropertyNumber = "DCP-2025-BATCH44-01", ItemName = "DepEd Computer Package (DCP) - Host PC & 50 Thin Clients",
                    Category = "DCP IT Package / Computer", Quantity = 51, Unit = "Units", Condition = "Serviceable", Location = "E-Classroom / DCP Lab",
                    SourceOfFund = "DepEd Central DCP", DateAcquired = "2025-02-14", EstimatedValue = 1250000, CustodianPerson = "FORTUNATO, ARTEMIO JR. FERNANDEZ (ICT Coordinator)"
                },
                new SchoolInventoryItem
                {
                    SchoolId = "502792", PropertyNumber = "DCP-2024-LAPTOP-01", ItemName = "Acer Celeron DepEd Laptops for Teachers",
                    Category = "DCP IT Package / Computer", Quantity = 25, Unit = "Units", Condition = "Serviceable", Location = "Faculty Rooms",
                    SourceOfFund = "DepEd Central DCP", DateAcquired = "2024-09-10", EstimatedValue = 750000, CustodianPerson = "CABRERA, MARISSA VELASCO (Property Custodian)"
                },
                new SchoolInventoryItem
                {
                    SchoolId = "502792", PropertyNumber = "FUR-2025-DESK-100", ItemName = "Ergonomic Student Armchairs (Plastic / Metal)",
                    Category = "Furniture / Armchairs", Quantity = 350, Unit = "Pieces", Condition = "Serviceable", Location = "Classrooms Grade 1 to 9",
                    SourceOfFund = "School MOOE", DateAcquired = "2025-06-01", EstimatedValue = 420000, CustodianPerson = "CABRERA, MARISSA VELASCO"
                },
                new SchoolInventoryItem
                {
                    SchoolId = "502792", PropertyNumber = "SCI-2025-KIT-03", ItemName = "Integrated Science Laboratory Apparatus & Microscope Set",
                    Category = "Science / Lab Equipment", Quantity = 12, Unit = "Sets", Condition = "Serviceable", Location = "Science Laboratory",
                    SourceOfFund = "LGU / SEF", DateAcquired = "2025-10-05", EstimatedValue = 185000, CustodianPerson = "RAMOS, MARILOU CADA (Science Coordinator)"
                },
                new SchoolInventoryItem
                {
                    SchoolId = "502792", PropertyNumber = "TV-2026-SMART-04", ItemName = "Samsung 55\" 4K UHD Smart Classroom Television",
                    Category = "Office Appliance / Smart TV", Quantity = 18, Unit = "Units", Condition = "Serviceable", Location = "Kinder to Grade 9 Classrooms",
                    SourceOfFund = "PTA Donation / Adopt-A-School", DateAcquired = "2026-01-20", EstimatedValue = 450000, CustodianPerson = "DE GUZMAN, ARMANDO VILLA"
                },
                // Umingan Central NHS Inventory Sample
                new SchoolInventoryItem
                {
                    SchoolId = "101928", PropertyNumber = "UCNHS-TVL-2025-01", ItemName = "Computer Servicing & Networking Lab Racks",
                    Category = "DCP IT Package / Computer", Quantity = 40, Unit = "Units", Condition = "Serviceable", Location = "TVL ICT Laboratory",
                    SourceOfFund = "DepEd Central DCP", DateAcquired = "2025-03-15", EstimatedValue = 980000, CustodianPerson = "ICT Coordinator"
                }
            );
            db.SaveChanges();
        }

        // 13. School MOOE Disbursals & Financial Transparency Board
        if (!db.MooeDisbursals.Any())
        {
            db.MooeDisbursals.AddRange(
                new SchoolMooeDisbursal
                {
                    SchoolId = "502792", MonthPeriod = "August 2026", ActivityTitle = "PANELCO III Electric Utility Billing & Local Water District",
                    Category = "Utilities", AmountAllocated = 25000, AmountDisbursed = 24150, DisbursementDate = "2026-08-05",
                    VoucherNumber = "DV-2026-08-001", LiquidationStatus = "Liquidated", Remarks = "Paid official electric & water utility billing for school facilities"
                },
                new SchoolMooeDisbursal
                {
                    SchoolId = "502792", MonthPeriod = "August 2026", ActivityTitle = "Catch-up Fridays & Reading Remediation Learning Modules Printing",
                    Category = "Instructional Materials", AmountAllocated = 35000, AmountDisbursed = 34800, DisbursementDate = "2026-08-12",
                    VoucherNumber = "DV-2026-08-002", LiquidationStatus = "Liquidated", Remarks = "A4 paper, ink consumables, and binding materials for 582 learners"
                },
                new SchoolMooeDisbursal
                {
                    SchoolId = "502792", MonthPeriod = "August 2026", ActivityTitle = "Preventive Maintenance of DCP Computer Lab Airconditioning & Wiring",
                    Category = "Repairs & Maintenance", AmountAllocated = 20000, AmountDisbursed = 18500, DisbursementDate = "2026-08-20",
                    VoucherNumber = "DV-2026-08-003", LiquidationStatus = "Liquidated", Remarks = "Cleaning and electrical diagnostic of E-Classroom"
                },
                new SchoolMooeDisbursal
                {
                    SchoolId = "502792", MonthPeriod = "September 2026", ActivityTitle = "Mid-Year In-Service Training (INSET) for 33 Teaching & Non-Teaching Staff",
                    Category = "Capacity Building", AmountAllocated = 30000, AmountDisbursed = 29400, DisbursementDate = "2026-09-02",
                    VoucherNumber = "DV-2026-09-001", LiquidationStatus = "Pending Liquidation", Remarks = "Workshop materials, technical honoraria, and learner evaluation sheets"
                }
            );
            db.SaveChanges();
        }

        // 14. School Health & Nutrition Records (SBFP)
        if (!db.HealthRecords.Any())
        {
            db.HealthRecords.AddRange(
                new SchoolHealthRecord
                {
                    SchoolId = "502792", SchoolYear = "SY 2026-2027", BaselinePeriod = "Beginning of School Year (BoSY)",
                    TotalWeighed = 549, NormalCount = 492, WastedCount = 38, SeverelyWastedCount = 9, OverweightCount = 10,
                    SbfpBeneficiaries = 47, DewormedCount = 520, FourPsCount = 142,
                    WashFacilitiesStatus = "Complete WASH facilities with handwashing stations",
                    SchoolNurseOrCoordinator = "MARISSA VELASCO CABRERA (Health & Nutrition Focal)"
                },
                new SchoolHealthRecord
                {
                    SchoolId = "101928", SchoolYear = "SY 2026-2027", BaselinePeriod = "Beginning of School Year (BoSY)",
                    TotalWeighed = 1420, NormalCount = 1290, WastedCount = 85, SeverelyWastedCount = 15, OverweightCount = 30,
                    SbfpBeneficiaries = 100, DewormedCount = 1350, FourPsCount = 310,
                    WashFacilitiesStatus = "Complete WASH facilities",
                    SchoolNurseOrCoordinator = "Division Nurse Coordinator"
                }
            );
            db.SaveChanges();
        }

        // 15. School Database Filing System & Photo Vault (Reporting MOVs, Bookkeeping & Archives)
        if (!db.SchoolFiles.Any())
        {
            db.SchoolFiles.AddRange(
                // 📸 Photo Documentation & MOVs
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Photo Documentation", Title = "2026 Brigada Eskwela Community Kickoff & Classroom Upgrades",
                    Description = "Official photo documentation of community stakeholders, parent volunteers, and teachers conducting classroom repairs and campus beautification.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-07-28", FileType = "image", FileName = "brigada_eskwela_2026_kickoff.jpg",
                    FileSize = "2.8 MB", Tags = "Brigada Eskwela, Community Partnership, Classroom Painting, MOV", CustodianOrUploader = "Dr. Armando Villa De Guzman",
                    FileUrl = "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1200&q=80"
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Photo Documentation", Title = "SBFP 120-Day Nutritional Feeding Program Launch & Weight Profiling",
                    Description = "Opening day of hot meals and fortified milk feeding for 47 identified wasted and severely wasted beneficiaries with height/weight documentation.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-08-14", FileType = "image", FileName = "sbfp_feeding_baseline_2026.jpg",
                    FileSize = "3.1 MB", Tags = "SBFP, Feeding Program, Nutrition, 4Ps, Health MOV", CustodianOrUploader = "Marissa Velasco Cabrera (Clinic Teacher)",
                    FileUrl = "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1200&q=80"
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Photo Documentation", Title = "3rd Quarter Nationwide Simultaneous Earthquake Drill (NSED / DRRM)",
                    Description = "Duck, Cover, and Hold simulation drill involving all 582 learners and 33 faculty members with evacuation to designated open grounds.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-09-10", FileType = "image", FileName = "nsed_q3_earthquake_drill.jpg",
                    FileSize = "2.2 MB", Tags = "DRRM, NSED, Earthquake Drill, Duck Cover Hold, Disaster Safety MOV", CustodianOrUploader = "School DRRM Focal Person",
                    FileUrl = "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80"
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Photo Documentation", Title = "National Learning Camp (NLC) Math & Reading Intervention Sessions",
                    Description = "Intensive small-group remediation sessions focusing on English reading comprehension and numeracy mastery.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-08-08", FileType = "image", FileName = "nlc_remediation_grade3.jpg",
                    FileSize = "1.9 MB", Tags = "National Learning Camp, Catch-up Fridays, Reading, Academic MOV", CustodianOrUploader = "Elementary Master Teacher",
                    FileUrl = "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80"
                },

                // 📖 Bookkeeping & Finance (MOOE / Accounting Archives)
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Bookkeeping & Finance", Title = "MOOE August 2026 Electric & Water Utility Payment Official Receipts",
                    Description = "Original official receipts and meter reading statements from PANELCO III and Umingan Water District with bank transfer confirmation.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-08-05", FileType = "pdf", FileName = "or_panelco_water_august2026.pdf",
                    FileSize = "1.4 MB", ReferenceNumber = "DV-2026-08-001", Amount = 24150.00m, Tags = "Utilities, Electric, Water, Official Receipt, MOOE, Audited",
                    CustodianOrUploader = "School Administrative Officer / Principal", FileUrl = ""
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Bookkeeping & Finance", Title = "DCP Batch 2024 Computer Package Inspection & Acceptance Report (IAR)",
                    Description = "Complete COA and DepEd division-signed Inspection and Acceptance Report for 30 desktop workstations and networking peripherals.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-02-15", FileType = "pdf", FileName = "iar_dcp_batch2024_computers.pdf",
                    FileSize = "3.5 MB", ReferenceNumber = "IAR-2026-02-04", Amount = 750000.00m, Tags = "DCP, Property, Inspection, IAR, Computer Lab, COA Compliance",
                    CustodianOrUploader = "School Property Custodian", FileUrl = ""
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Bookkeeping & Finance", Title = "Instructional Paper & Ink Printing Supplies Sales Invoice & Purchase Request",
                    Description = "Certified BIR Sales Invoice from accredited local merchant for 120 reams A4 paper and 4-color continuous ink bottles.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-08-12", FileType = "pdf", FileName = "si_printing_supplies_q1.pdf",
                    FileSize = "980 KB", ReferenceNumber = "SI-88392 / PR-08-12", Amount = 34800.00m, Tags = "Supplies, Paper, Ink, Sales Invoice, PR, MOOE Liquidation",
                    CustodianOrUploader = "BAC Committee Secretariat", FileUrl = ""
                },

                // 📊 Accomplishment & Compliance Reports
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Accomplishment Reports", Title = "School Monitoring, Evaluation & Adjustment (SMEA) Q2 Consolidated Report",
                    Description = "Quarterly analysis of enrollment stability, drop-out reduction, attendance index, and academic mastery across all grade levels.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-09-30", FileType = "doc", FileName = "smea_quarter2_consolidated_report.docx",
                    FileSize = "2.1 MB", ReferenceNumber = "SMEA-2026-Q2", Tags = "SMEA, Performance, KPI, Quarterly Report, Academic Mastery",
                    CustodianOrUploader = "SMEA Planning Coordinator", FileUrl = ""
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Accomplishment Reports", Title = "School Improvement Plan (SIP 2025-2028) Strategic Blueprint",
                    Description = "Multi-year school improvement roadmap endorsed by Division Superintendent and community stakeholders.",
                    SchoolYear = "SY 2025-2026", ActivityDate = "2025-06-15", FileType = "pdf", FileName = "don_montano_sip_2025_2028.pdf",
                    FileSize = "8.4 MB", ReferenceNumber = "SIP-502792-2025", Tags = "SIP, 3-Year Plan, Strategic Goals, SBM, DepEd Division Approved",
                    CustodianOrUploader = "School Head & SPT Members", FileUrl = ""
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "Accomplishment Reports", Title = "Annual Implementation Plan (AIP FY 2026) Work & Financial Plan Matrix",
                    Description = "Official AIP matrix mapping approved school projects, performance targets, and funding breakdown.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-01-10", FileType = "sheet", FileName = "aip_fy2026_wfp_matrix.xlsx",
                    FileSize = "1.2 MB", ReferenceNumber = "AIP-2026-FINAL", Tags = "AIP, Work and Financial Plan, Budget, MOOE Allocation, SBM",
                    CustodianOrUploader = "School Finance Officer", FileUrl = ""
                },

                // 🗄️ General Administrative & Future-Use Archives
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "General Administrative", Title = "PTA General Assembly Resolution on Campus Security & Night Illumination",
                    Description = "Unanimously approved resolution funding solar perimeter lights and volunteer barangay tanod night patrols.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-07-20", FileType = "pdf", FileName = "pta_resolution_01_security_lighting.pdf",
                    FileSize = "750 KB", ReferenceNumber = "PTA-RES-2026-01", Tags = "PTA, Board Resolution, Campus Security, Stakeholder Support",
                    CustodianOrUploader = "General PTA Secretary", FileUrl = ""
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "General Administrative", Title = "DepEd Division Memorandum on AI Classroom Integration & Digital Ethics",
                    Description = "Official guidelines for utilizing artificial intelligence tools in public elementary and high school classrooms.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-08-01", FileType = "pdf", FileName = "division_memo_ai_digital_classrooms.pdf",
                    FileSize = "1.1 MB", ReferenceNumber = "Div-Memo-142-s2026", Tags = "DepEd Division Memo, ICT, AI Integration, Guidelines, Policy",
                    CustodianOrUploader = "School ICT Coordinator", FileUrl = ""
                },
                new SchoolFileItem
                {
                    SchoolId = "502792", Category = "General Administrative", Title = "Memorandum of Agreement (MOA) with LGU Umingan for Covered Court Upkeep",
                    Description = "Bilateral agreement authorizing weekend community sports use in exchange for municipal maintenance and structural repairs.",
                    SchoolYear = "SY 2025-2026", ActivityDate = "2025-09-18", FileType = "pdf", FileName = "moa_lgu_covered_court_usage.pdf",
                    FileSize = "1.8 MB", ReferenceNumber = "MOA-LGU-502792-2025", Tags = "MOA, Legal Agreement, LGU Umingan, School Gymnasium, Partnership",
                    CustodianOrUploader = "Dr. Armando Villa De Guzman", FileUrl = ""
                },

                // Umingan Central NHS sample files
                new SchoolFileItem
                {
                    SchoolId = "101928", Category = "Photo Documentation", Title = "Senior High School TVL-ICT Networking Showcase & Demo",
                    Description = "Grade 12 learners presenting live LAN configurations and server deployments.",
                    SchoolYear = "SY 2026-2027", ActivityDate = "2026-09-15", FileType = "image", FileName = "ucnhs_tvl_expo.jpg",
                    FileSize = "3.4 MB", Tags = "TVL, ICT, Senior High, Showcase, MOV", CustodianOrUploader = "TVL Department Head",
                    FileUrl = "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80"
                }
            );
            db.SaveChanges();
        }

        // 13. Official CSC / DepEd Personnel Service Records (34 records, 406 service lines)
        if (!db.ServiceRecords.Any())
        {
            var candidates = new[]
            {
                Path.Combine(AppContext.BaseDirectory, "Data", "serviceRecordsSeed.json"),
                Path.Combine(Directory.GetCurrentDirectory(), "Data", "serviceRecordsSeed.json")
            };
            var seedPath = candidates.FirstOrDefault(File.Exists);
            if (seedPath is not null)
            {
                var json = File.ReadAllText(seedPath);
                var opts = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                var seedRecords = JsonSerializer.Deserialize<List<SchoolServiceRecord>>(json, opts) ?? new();
                foreach (var rec in seedRecords)
                {
                    var entries = rec.Entries ?? new();
                    rec.Id = 0;
                    rec.UpdatedAt = DateTime.UtcNow;
                    db.ServiceRecords.Add(rec);
                    db.SaveChanges();

                    int order = 1;
                    foreach (var entry in entries)
                    {
                        entry.Id = 0;
                        entry.ServiceRecordId = rec.Id;
                        entry.SchoolId = rec.SchoolId;
                        if (entry.SortOrder <= 0) entry.SortOrder = order;
                        order++;
                        db.ServiceRecordEntries.Add(entry);
                    }
                    db.SaveChanges();
                }
            }
        }

        // 14. Official DepEd / CSC Form No. 6 Leave Ledgers & Historical Applications
        LeaveSeedData.Seed(db);

        // 15. Early-Warning District & School Programs, Events & Advisories
        if (!db.DistrictEvents.Any())
        {
            db.DistrictEvents.AddRange(
                new DistrictProgramEvent
                {
                    SchoolId = "DISTRICT",
                    ScopeLabel = "UMINGAN DISTRICT II (ALL 30+ SCHOOLS)",
                    Category = "Urgent Advisory / Memo",
                    Priority = "Urgent",
                    TargetAudiencesJson = "[\"School Heads\",\"Non-Teaching Staff\"]",
                    Title = "URGENT: Year-End MOOE Liquidation, Mandatory Leave & CSC Form 6 Filing Cut-Off",
                    Description = "All School Heads, Administrative Officers (AO II), and PDO I personnel are advised to finalize Q4 MOOE liquidation vouchers, verify Service Records (CSC Form 211), and submit pending Mandatory/Forced Leave and Wellness Leave (DO No. 002, s. 2026) applications via CS Form No. 6 before year-end processing.",
                    EventDate = "2026-12-11",
                    EventTime = "08:00 AM - 05:00 PM",
                    DeadlineDate = "2026-12-12",
                    VenueOrLink = "UMINGAN DISTRICT II Office / Online Portal Submission",
                    MemoRefNumber = "Dist-Adv-2026-121",
                    RequiredAction = "1) Reconcile MOOE vouchers & upload receipts to File Vault; 2) Verify employee Wellness & Forced Leave credits; 3) Click Acknowledge below once briefed.",
                    PostedBy = "Dr. Ruby Almonte Balignasay, PSDS",
                    PostedRole = "Public Schools District Supervisor",
                    IsPinned = true,
                    AcknowledgementsJson = "[{\"schoolId\":\"502792\",\"name\":\"Dr. Armando Villa De Guzman\",\"role\":\"School Head\",\"acknowledgedAt\":\"2026-12-10T09:15:00Z\"},{\"schoolId\":\"502792\",\"name\":\"AVIGUETERO, RONNEL MISLANG\",\"role\":\"Non-Teaching Staff\",\"acknowledgedAt\":\"2026-12-10T10:05:00Z\"}]"
                },
                new DistrictProgramEvent
                {
                    SchoolId = "DISTRICT",
                    ScopeLabel = "UMINGAN DISTRICT II (PSDS COMMAND)",
                    Category = "School Heads Conference (ManCom)",
                    Priority = "High",
                    TargetAudiencesJson = "[\"School Heads\"]",
                    Title = "District Management Committee (ManCom) & Early Q1 SY 2026-2027 Operational Briefing",
                    Description = "Mandatory attendance for all Elementary, Integrated, and Secondary School Heads / TICs across UMINGAN DISTRICT II. Agenda includes LIS/EBEIS enrollment audit, SBFP feeding validation, Class Section Teacher-Learner ratios, and early deployment of School Improvement Plan (SIP) targets.",
                    EventDate = "2026-12-14",
                    EventTime = "09:00 AM - 03:00 PM",
                    DeadlineDate = "2026-12-13",
                    VenueOrLink = "Don Montano Central Integrated School Covered Court",
                    MemoRefNumber = "Dist-Memo-2026-118",
                    RequiredAction = "Bring updated School Profile summary, Attendance Rate report, and 5-Year Enrollment Trend sheet. Confirm attendance via Acknowledge button.",
                    PostedBy = "Dr. Ruby Almonte Balignasay, PSDS",
                    PostedRole = "Public Schools District Supervisor",
                    IsPinned = true,
                    AcknowledgementsJson = "[{\"schoolId\":\"502792\",\"name\":\"Dr. Armando Villa De Guzman\",\"role\":\"School Head\",\"acknowledgedAt\":\"2026-12-10T11:30:00Z\"}]"
                },
                new DistrictProgramEvent
                {
                    SchoolId = "DISTRICT",
                    ScopeLabel = "UMINGAN DISTRICT II (ALL FACULTY & STAFF)",
                    Category = "INSET / LAC Training",
                    Priority = "High",
                    TargetAudiencesJson = "[\"School Heads\",\"Teaching Staff\",\"Non-Teaching Staff\"]",
                    Title = "District Orientation on Digital AI Classrooms, Mental Health & Wellness Leave Guidelines",
                    Description = "Comprehensive orientation for all Teachers and Non-Teaching personnel covering CSC MC No. 01, s. 2026 / DepEd Order No. 002, s. 2026 (5-Day Wellness Leave digital filing via CS Form No. 6), DepEd Service Credits (DO 53), and AI Classroom Ethics Guidelines.",
                    EventDate = "2026-12-16",
                    EventTime = "01:00 PM - 04:30 PM",
                    DeadlineDate = "2026-12-15",
                    VenueOrLink = "Hybrid — District E-Classroom Hub & Google Meet",
                    MemoRefNumber = "Div-Memo-142-s2026",
                    RequiredAction = "School Heads shall cascade schedule to all Teaching & Non-Teaching staff. Every personnel must log in to check their automated Leave Credits.",
                    PostedBy = "Dr. Ruby Almonte Balignasay, PSDS",
                    PostedRole = "Public Schools District Supervisor",
                    IsPinned = false,
                    AcknowledgementsJson = "[]"
                },
                new DistrictProgramEvent
                {
                    SchoolId = "502792",
                    ScopeLabel = "Don Montano Central Integrated School (502792)",
                    Category = "Compliance Deadline",
                    Priority = "Normal",
                    TargetAudiencesJson = "[\"Teaching Staff\",\"Non-Teaching Staff\"]",
                    Title = "DMCIS Pre-Break Grade Consolidation, SF3 Book Inventory & Classroom Safety Inspection",
                    Description = "All Grade 1-9 & ALS advisers and property custodians are reminded to inspect E-Classroom DCP equipment, submit damaged textbook lists under Assets SF3, and update learner nutritional status prior to December break.",
                    EventDate = "2026-12-18",
                    EventTime = "08:30 AM - 12:00 NN",
                    DeadlineDate = "2026-12-18",
                    VenueOrLink = "Don Montano Central Integrated School Campus",
                    MemoRefNumber = "DMCIS-Adv-2026-042",
                    RequiredAction = "Update Section adviser records & upload inspection photos in Filing & Photos Vault.",
                    PostedBy = "Dr. Armando Villa De Guzman",
                    PostedRole = "School Head",
                    IsPinned = false,
                    AcknowledgementsJson = "[]"
                }
            );
            db.SaveChanges();
        }
    }
}
