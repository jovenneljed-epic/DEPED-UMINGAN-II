using System.ComponentModel.DataAnnotations.Schema;

namespace DepEdSchoolCMS.Api.Models;

public class SchoolProfile
{
    public int Id { get; set; } = 1;
    public string SchoolName { get; set; } = "Don Montano Central Integrated School";
    public string SchoolId { get; set; } = "502792";
    public string Region { get; set; } = "Region I - Ilocos Region";
    public string Division { get; set; } = "Schools Division Office of Pangasinan II";
    public string District { get; set; } = "Umingan District II";
    public string Address { get; set; } = "Don Montano, Umingan, Pangasinan";
    public string Email { get; set; } = "502792@deped.gov.ph";
    public string Phone { get; set; } = "09171148527";
    public string SchoolHead { get; set; } = "Dr. Armando Villa De Guzman, School Principal III";
    public string Vision { get; set; } = "We dream of Filipinos who passionately love their country and whose values and competencies enable them to realize their full potential and contribute meaningfully to building the nation.";
    public string Mission { get; set; } = "To protect and promote the right of every Filipino to quality, equitable, culture-based, and complete basic education.";
    public string CoreValues { get; set; } = "Maka-Diyos, Maka-tao, Makakalikasan, Makabansa";
    public string LogoUrl { get; set; } = "";
}

public class DistrictSchool
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string Name { get; set; } = "Don Montano Central Integrated School";
    public string Level { get; set; } = "Integrated School";
    public string Zone { get; set; } = "Umingan District II";
    public string Principal { get; set; } = "Dr. Armando Villa De Guzman, School Principal III";
    public string Contact { get; set; } = "09171148527";
    public string LogoUrl { get; set; } = "";
    public string CoverUrl { get; set; } = "";
    public string Motto { get; set; } = "Excellence in Service, Integrity in Character";
    public string Bio { get; set; } = "Leading the charge in digital transformation, curriculum innovation, learner equity, and child-friendly educational environments across Umingan District II.";
    public string FbPageUrl { get; set; } = "";
    public string TwitterUrl { get; set; } = "";
    public string YoutubeUrl { get; set; } = "";
    public string Status { get; set; } = "Operational";
    public string Address { get; set; } = "Don Montano, Umingan, Pangasinan";
    public string GradeLevels { get; set; } = "Kindergarten to Grade 9, ALS";
    public int TotalEnrollment { get; set; } = 582; // 549 regular + 33 ALS
    public int TeachingCount { get; set; } = 25; // 19 elem + 3 JHS + 3 ALS
    public int NonTeachingCount { get; set; } = 8; // 1 Principal, 1 AO II, 1 PDO I, 5 ADAS
    public int OtherPersonnelCount { get; set; } = 10; // 4 LSB, 1 GIP, 2 JO Admin, 1 Sub, 1 Guard, 1 Utility
    public int ClassroomsCount { get; set; } = 18;
    public string Facilities { get; set; } = "E-Classroom (DCP), Science Lab, Covered Gym, Reading Center, Gulayan sa Paaralan";
    public string Programs { get; set; } = "ALS (Elementary & JHS), Catch-up Fridays, Early Language Literacy, Reading Remediation";
    public string Classification { get; set; } = "Public Integrated School";
    public string SpecialCurricular { get; set; } = "Special Program in Journalism (SPJ), Science Class, Scouting";

    [NotMapped]
    public string? LoginEmail { get; set; }
    [NotMapped]
    public string? LoginPassword { get; set; }
}

// Full Personnel Itemization matching DepEd PSIPOP & Plantilla
public class SchoolPersonnel
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string EmployeeNumber { get; set; } = "";
    public string ItemNumber { get; set; } = "";
    public string FullName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string MiddleName { get; set; } = "";
    public string Position { get; set; } = "Teacher I";
    public int? SalaryGrade { get; set; }
    public int? Step { get; set; }
    public decimal? AuthorizedSalary { get; set; }
    public decimal? ActualSalary { get; set; }
    public decimal? MonthlySalary { get; set; }
    public string DateOfOriginalAppointment { get; set; } = "";
    public string DateOfLatestAppointment { get; set; } = "";
    public string EmploymentStatus { get; set; } = "Permanent"; // Permanent, Contract of Service, Substitute
    public string CivilServiceEligibility { get; set; } = "LET";
    public string YearsInService { get; set; } = "";
    public string Sex { get; set; } = "F";
    public string DateOfBirth { get; set; } = "";
    public int Age { get; set; }
    public string TIN { get; set; } = "";
    public string GsisBpNumber { get; set; } = "";
    public string PagIbigNumber { get; set; } = "";
    public string PhilHealthNumber { get; set; } = "";
    public string PermanentAddress { get; set; } = "";
    public string ContactNumber { get; set; } = "";
    public string EmailAddress { get; set; } = "";
    public string FacebookName { get; set; } = "";
    public string PersonnelType { get; set; } = "Teaching"; // Teaching, Non-Teaching
    public string Department { get; set; } = "Elementary"; // Elementary, JHS, ALS, Division, Administrative, Other/LSB
    public string GradeAssignment { get; set; } = "";
    public string SectionAssignment { get; set; } = "";

    [NotMapped]
    public string? LoginPassword { get; set; }
}

// Official CSC / DepEd Personnel Service Record Profile & Chronological Appointment Rows
public class SchoolServiceRecord
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public int? PersonnelId { get; set; }
    public string EmployeeName { get; set; } = "";
    public string MaidenName { get; set; } = "";
    public string BirthDate { get; set; } = "";
    public string BirthPlace { get; set; } = "";
    public string FirstDayOfService { get; set; } = "";
    public string Tin { get; set; } = "";
    public string GsisBpNumber { get; set; } = "";
    public string EmployeeNumber { get; set; } = "";
    public string CertifiedCorrectName { get; set; } = "";
    public string CertifiedCorrectTitle { get; set; } = "";
    public string CertifiedByName { get; set; } = "";
    public string CertifiedByTitle { get; set; } = "";
    public string NotedByName { get; set; } = "";
    public string NotedByTitle { get; set; } = "";
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [NotMapped]
    public List<ServiceRecordEntry> Entries { get; set; } = new();
}

public class ServiceRecordEntry
{
    public int Id { get; set; }
    public int ServiceRecordId { get; set; }
    public string SchoolId { get; set; } = "502792";
    public int SortOrder { get; set; }
    public string DateFrom { get; set; } = "";
    public string DateTo { get; set; } = "";
    public string Designation { get; set; } = "";
    public string Status { get; set; } = "";
    public string Salary { get; set; } = "";
    public string OfficeEntityDiv { get; set; } = "";
    public string LeaveAbsWop { get; set; } = "None";
    public string SeparationDate { get; set; } = "None";
    public string SeparationCause { get; set; } = "None";
    public string Remarks { get; set; } = "";
}

// Per-Personnel Leave Credits & Entitlements Ledger (EO 292 / DO 53 s. 2003 / DO 002 s. 2026)
public class SchoolLeaveBalance
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public int? PersonnelId { get; set; }
    public string EmployeeKey { get; set; } = "";
    public string EmployeeName { get; set; } = "";
    public string Position { get; set; } = "";
    public string PersonnelGroup { get; set; } = "Non-Teaching"; // Teaching | Non-Teaching
    public decimal MonthlySalary { get; set; }
    public decimal VlEarned { get; set; } = 15m;
    public decimal SlEarned { get; set; } = 15m;
    public decimal ServiceCredits { get; set; } = 0m;
    public decimal WellnessQuota { get; set; } = 5m;
    public decimal SplQuota { get; set; } = 3m;
    public decimal ForcedLeaveQuota { get; set; } = 5m;
    public decimal CalamityQuota { get; set; } = 5m;
    public string AsOfDate { get; set; } = "";
    public string LastAccrualMonth { get; set; } = "";
    public string Remarks { get; set; } = "";
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

// Official Civil Service Form No. 6 (Revised 2020, Annex A) - Application for Leave
public class SchoolLeaveApplication
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public int? PersonnelId { get; set; }
    public string EmployeeKey { get; set; } = "";
    public string OfficeDepartment { get; set; } = "UMINGAN II / DON MONTANO INTEGRATED SCHOOL";
    public string LastName { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string MiddleName { get; set; } = "";
    public string DateOfFiling { get; set; } = "";
    public string Position { get; set; } = "";
    public decimal Salary { get; set; }
    public string PersonnelGroup { get; set; } = "Non-Teaching";
    public string LeaveType { get; set; } = "Vacation Leave";
    public string LeaveDetailsType { get; set; } = "Within the Philippines";
    public string LeaveDetailsSpecify { get; set; } = "";
    public decimal WorkingDaysApplied { get; set; } = 1m;
    public string InclusiveDates { get; set; } = "";
    public string Commutation { get; set; } = "Not Requested";
    public string CertAsOfDate { get; set; } = "";
    public decimal VlTotalEarned { get; set; }
    public decimal VlLessThisApp { get; set; }
    public decimal VlBalance { get; set; }
    public decimal SlTotalEarned { get; set; }
    public decimal SlLessThisApp { get; set; }
    public decimal SlBalance { get; set; }
    public string Recommendation { get; set; } = "For approval";
    public string DisapprovalReason { get; set; } = "";
    public decimal ApprovedDaysWithPay { get; set; }
    public decimal ApprovedDaysWithoutPay { get; set; }
    public string ApprovedOthersSpecify { get; set; } = "";
    public string Status { get; set; } = "Pending"; // Pending | Recommended | Approved | Disapproved | Cancelled
    public string CertifyingOfficerName { get; set; } = "";
    public string CertifyingOfficerTitle { get; set; } = "Administrative Officer II";
    public string RecommendingOfficerName { get; set; } = "";
    public string RecommendingOfficerTitle { get; set; } = "Principal III";
    public string ApprovingOfficerName { get; set; } = "";
    public string ApprovingOfficerTitle { get; set; } = "Assistant Schools Division Superintendent";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

// Class Sections & Enrollment Breakdown
public class SchoolClassSection
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string SchoolYear { get; set; } = "SY 2026-2027";
    public string GradeLevel { get; set; } = "Grade 1";
    public string SectionName { get; set; } = "Simeon";
    public int MaleCount { get; set; }
    public int FemaleCount { get; set; }
    public int TotalCount { get; set; }
    public string AdviserTeacher { get; set; } = "";
}

// Historical Longitudinal Enrollment Trends
public class SchoolEnrollmentTrend
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string SchoolYear { get; set; } = "";
    public int MaleCount { get; set; }
    public int FemaleCount { get; set; }
    public int TotalCount { get; set; }
    public int AlsCount { get; set; }
    public string Notes { get; set; } = "";
}

// HR Attrition & Transitions Log
public class SchoolPersonnelMovement
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string EmployeeName { get; set; } = "";
    public string Position { get; set; } = "";
    public string MovementType { get; set; } = "TRANSFERRED"; // RETIRED, TRANSFERRED, RESIGNATION
    public string NewStation { get; set; } = "";
    public string EffectivityDate { get; set; } = "";
    public string Remarks { get; set; } = "";
}

// National Compensation Standard / Salary Schedule (NBC 601)
public class SalaryScheduleRate
{
    public int Id { get; set; }
    public int Year { get; set; } = 2026;
    public int SalaryGrade { get; set; }
    public int Step { get; set; }
    public decimal MonthlyRate { get; set; }
}

// Learner Masterlist / LIS / SF1 School Register
public class SchoolLearner
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string LRN { get; set; } = ""; // 12-digit DepEd LRN
    public string FullName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string MiddleName { get; set; } = "";
    public string Sex { get; set; } = "M"; // Male, Female
    public string BirthDate { get; set; } = "";
    public int Age { get; set; }
    public string GradeLevel { get; set; } = "Grade 1";
    public string Section { get; set; } = "Simeon";
    public string Adviser { get; set; } = "";
    public string GuardianName { get; set; } = "";
    public string GuardianContact { get; set; } = "";
    public string Address { get; set; } = "";
    public bool Is4PsBeneficiary { get; set; } = false;
    public string NutritionalStatus { get; set; } = "Normal"; // Normal, Wasted, Severely Wasted, Overweight
    public string EnrollmentStatus { get; set; } = "Enrolled"; // Enrolled, Transferred Out, Dropped Out, Promoted
    public string SchoolYear { get; set; } = "SY 2026-2027";
}

// School Physical Assets, DCP Packages & Property Inventory (SF3 / Property Custodian)
public class SchoolInventoryItem
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string PropertyNumber { get; set; } = "";
    public string ItemName { get; set; } = "";
    public string Category { get; set; } = "DCP IT Package / Computer";
    public int Quantity { get; set; } = 1;
    public string Unit { get; set; } = "Units";
    public string Condition { get; set; } = "Serviceable";
    public string Location { get; set; } = "E-Classroom";
    public string SourceOfFund { get; set; } = "DepEd Central DCP";
    public string DateAcquired { get; set; } = "";
    public decimal? EstimatedValue { get; set; }
    public string CustodianPerson { get; set; } = "";
}

// School MOOE Disbursals & Financial Transparency Board (SIP / AIP Liquidation)
public class SchoolMooeDisbursal
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string MonthPeriod { get; set; } = "August 2026";
    public string ActivityTitle { get; set; } = "";
    public string Category { get; set; } = "Utilities";
    public decimal AmountAllocated { get; set; }
    public decimal AmountDisbursed { get; set; }
    public string DisbursementDate { get; set; } = "";
    public string VoucherNumber { get; set; } = "";
    public string LiquidationStatus { get; set; } = "Liquidated";
    public string Remarks { get; set; } = "";
}

// School Health, Nutrition & SBFP Annual Baseline
public class SchoolHealthRecord
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string SchoolYear { get; set; } = "SY 2026-2027";
    public string BaselinePeriod { get; set; } = "Beginning of School Year (BoSY)";
    public int TotalWeighed { get; set; }
    public int NormalCount { get; set; }
    public int WastedCount { get; set; }
    public int SeverelyWastedCount { get; set; }
    public int OverweightCount { get; set; }
    public int SbfpBeneficiaries { get; set; }
    public int DewormedCount { get; set; }
    public int FourPsCount { get; set; }
    public string WashFacilitiesStatus { get; set; } = "Complete WASH facilities";
    public string SchoolNurseOrCoordinator { get; set; } = "";
}

// School Database Filing System & Photo Vault (Reporting MOVs, Bookkeeping, Compliance & Future Use Archive)
public class SchoolFileItem
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string Category { get; set; } = "Photo Documentation"; // Photo Documentation, Bookkeeping & Finance, Accomplishment Reports, General Administrative
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string SchoolYear { get; set; } = "SY 2026-2027";
    public string ActivityDate { get; set; } = "";
    public string FileUrl { get; set; } = "";
    public string FileName { get; set; } = "";
    public string FileType { get; set; } = "image"; // image, pdf, sheet, doc, archive
    public string FileSize { get; set; } = "";
    public string Tags { get; set; } = "";
    public string ReferenceNumber { get; set; } = "";
    public decimal? Amount { get; set; }
    public string CustodianOrUploader { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SchoolPost
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string ModuleType { get; set; } = "news";
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string FileUrl { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SchoolTeacher
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public string Name { get; set; } = "";
    public string Position { get; set; } = "Teacher I";
    public string Major { get; set; } = "General Education";
    public string Email { get; set; } = "";
    public string PhotoUrl { get; set; } = "";
}

public class SchoolMonitoring
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "502792";
    public int MaleStudents { get; set; } = 285;
    public int FemaleStudents { get; set; } = 264;
    public double AttendanceRate { get; set; } = 96.8;
    public double AcademicPerformance { get; set; } = 89.2;
}

public class PsdsProfile
{
    public int Id { get; set; }
    public string DistrictId { get; set; } = "umingan-district";
    public string Name { get; set; } = "Dr. Ruby Almonte Balignasay, PSDS";
    public string Title { get; set; } = "Public Schools District Supervisor";
    public string Bio { get; set; } = "Pioneering digital governance, educational equity, and instructional excellence across Umingan District II public institutions.";
    public string Achievements { get; set; } = "🏆 National Awardee - Outstanding District Supervisor (2025)\n📜 Author of District Memo on AI & Digital Classroom Integration\n🎓 Doctor of Education in Educational Management\n🏅 37 Years of Distinguished Public Service in Basic Education";
    public string PhotoUrl { get; set; } = "";
}

public class PsdsAchievement
{
    public int Id { get; set; }
    public string DistrictId { get; set; } = "umingan-district";
    public string Category { get; set; } = "Awards";
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string FileUrl { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PsdsDocument
{
    public int Id { get; set; }
    public string DistrictId { get; set; } = "umingan-district";
    public string SchoolId { get; set; } = "502792";
    public string Category { get; set; } = "📥 SCHOOL SUBMISSIONS";
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string FileUrl { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class DepEdUser
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public string Role { get; set; } = "School Head";
    public string SchoolId { get; set; } = "";
    public string Name { get; set; } = "";
    public bool IsVerified { get; set; } = true;
}

public class Article
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Summary { get; set; } = "";
    public string Content { get; set; } = "";
    public string Category { get; set; } = "News";
    public string Author { get; set; } = "";
    public string Status { get; set; } = "Published";
    public string FeaturedImageUrl { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PublishedAt { get; set; }
}

public class Announcement
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Content { get; set; } = "";
    public DateTime? PublishUntil { get; set; }
    public bool IsPublished { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class EventItem
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public DateTime EventDate { get; set; }
    public string Location { get; set; } = "";
}

// Early-Warning District & School Programs, Events, Advisories & Read-Receipt Dispatch
public class DistrictProgramEvent
{
    public int Id { get; set; }
    public string SchoolId { get; set; } = "DISTRICT"; // "DISTRICT" or specific SchoolId
    public string ScopeLabel { get; set; } = "UMINGAN DISTRICT II";
    public string Category { get; set; } = "Urgent Advisory / Memo";
    public string Priority { get; set; } = "Urgent"; // Urgent | High | Normal
    public string TargetAudiencesJson { get; set; } = "[\"School Heads\",\"Teaching Staff\",\"Non-Teaching Staff\"]";
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string EventDate { get; set; } = "";
    public string EventTime { get; set; } = "";
    public string DeadlineDate { get; set; } = "";
    public string VenueOrLink { get; set; } = "";
    public string MemoRefNumber { get; set; } = "";
    public string RequiredAction { get; set; } = "";
    public string AttachmentUrl { get; set; } = "";
    public string PostedBy { get; set; } = "";
    public string PostedRole { get; set; } = "";
    public bool IsPinned { get; set; }
    public string AcknowledgementsJson { get; set; } = "[]";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
