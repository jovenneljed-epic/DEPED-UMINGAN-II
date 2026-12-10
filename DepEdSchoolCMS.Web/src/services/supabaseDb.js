import { supabase, isSupabaseConfigured } from './supabaseClient';
import seededData from './seededData.json';
import { seededLeaveBalances, seededLeaveApplications } from './seededLeaveData';
import { seededDistrictEvents } from './seededEventsData';

const isSchemaMissingError = (err) => {
  const msg = String(err?.message || '').toLowerCase();
  const code = String(err?.code || '');
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    code === '42703' ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
};

const isNetworkOrUnavailable = (err) => {
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('fetch');
};

// Re-throw real validation/permission errors; mark schema/network gaps cleanly so caller can fall back gracefully
export class SupabaseFallbackError extends Error {
  constructor(message, reason = 'schema') {
    super(message);
    this.name = 'SupabaseFallbackError';
    this.reason = reason;
  }
}

function assertSbOk({ data, error }, context = 'Supabase operation') {
  if (!error) return data;
  if (isSchemaMissingError(error)) {
    throw new SupabaseFallbackError(`${context}: ${error.message}`, 'schema');
  }
  if (isNetworkOrUnavailable(error)) {
    throw new SupabaseFallbackError(`${context}: ${error.message}`, 'network');
  }
  throw new Error(error.message || `${context} failed.`);
}

const cleanStr = (v) => String(v ?? '').trim();
const resolvePersonnelEmail = (p, sid) => {
  const effectiveSid = cleanStr(sid || p?.schoolId || p?.school_id);
  const email = cleanStr(p?.emailAddress || p?.emailDepEd || p?.email_address).toLowerCase();
  if (email) return email;
  const slugSource = p?.employeeNumber || p?.employee_number || p?.fullName || p?.full_name || `staff${p?.id || ''}`;
  const slug = String(slugSource).replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || `staff${p?.id || ''}`;
  return `${slug}.${effectiveSid}@deped.gov.ph`;
};

// ==========================================
// COLUMN MAPPERS (Postgres snake_case <-> App)
// ==========================================
const mapSchoolFromDb = (r) =>
  !r
    ? null
    : {
        id: r.id,
        school_id: r.school_id,
        schoolId: r.school_id,
        name: r.name,
        level: r.level || 'Elementary',
        zone: r.zone || 'Cluster 1',
        principal: r.principal || '',
        contact: r.contact || '',
        logo_url: r.logo_url || '',
        cover_url: r.cover_url || '',
        motto: r.motto || '',
        bio: r.bio || '',
        fb_page_url: r.fb_page_url || '',
        twitter_url: r.twitter_url || '',
        youtube_url: r.youtube_url || '',
        status: r.status || 'Operational',
        address: r.address || '',
        grade_levels: r.grade_levels || '',
        total_enrollment: r.total_enrollment ?? 0,
        teaching_count: r.teaching_count ?? 0,
        non_teaching_count: r.non_teaching_count ?? 0,
        other_personnel_count: r.other_personnel_count ?? 0,
        classrooms_count: r.classrooms_count ?? 0,
        facilities: r.facilities || '',
        programs: r.programs || '',
        classification: r.classification || 'Public Elementary',
        special_curricular: r.special_curricular || ''
      };

const mapSchoolToDb = (s) => ({
  school_id: String(s.schoolId || s.school_id || '').trim(),
  name: s.name || '',
  level: s.level || 'Elementary',
  zone: s.zone || 'Umingan District II',
  principal: s.principal || '',
  contact: s.contact || '',
  logo_url: s.logoUrl ?? s.logo_url ?? '',
  cover_url: s.coverUrl ?? s.cover_url ?? '',
  motto: s.motto || '',
  bio: s.bio || '',
  fb_page_url: s.fbPageUrl ?? s.fb_page_url ?? '',
  twitter_url: s.twitterUrl ?? s.twitter_url ?? '',
  youtube_url: s.youtubeUrl ?? s.youtube_url ?? '',
  status: s.status || 'Operational',
  address: s.address || '',
  grade_levels: s.gradeLevels ?? s.grade_levels ?? '',
  total_enrollment: parseInt(s.totalEnrollment ?? s.total_enrollment) || 0,
  teaching_count: parseInt(s.teachingCount ?? s.teaching_count) || 0,
  non_teaching_count: parseInt(s.nonTeachingCount ?? s.non_teaching_count) || 0,
  classrooms_count: parseInt(s.classroomsCount ?? s.classrooms_count) || 0,
  facilities: s.facilities || '',
  programs: s.programs || '',
  classification: s.classification || 'Public School',
  special_curricular: s.specialCurricular ?? s.special_curricular ?? ''
});

const mapPersonnelFromDb = (p) =>
  !p
    ? null
    : {
        id: p.id,
        schoolId: p.school_id,
        employeeNumber: p.employee_number || '',
        itemNumber: p.item_number || '',
        fullName: p.full_name || '',
        lastName: p.last_name || '',
        firstName: p.first_name || '',
        middleName: p.middle_name || '',
        position: p.position || 'Teacher I',
        salaryGrade: p.salary_grade ?? 11,
        step: p.step ?? 1,
        authorizedSalary: p.authorized_salary ?? 0,
        actualSalary: p.actual_salary ?? 0,
        monthlySalary: p.monthly_salary ?? p.actual_salary ?? 0,
        dateOfOriginalAppointment: p.date_of_original_appointment || '',
        dateOfLatestAppointment: p.date_of_latest_appointment || '',
        employmentStatus: p.employment_status || 'Permanent',
        civilServiceEligibility: p.civil_service_eligibility || 'LET',
        yearsInService: p.years_in_service || '',
        sex: p.sex || 'F',
        dateOfBirth: p.date_of_birth || '',
        age: p.age ?? 0,
        tin: p.tin || '',
        gsisBpNumber: p.gsis_bp_number || '',
        pagIbigNumber: p.pag_ibig_number || '',
        philHealthNumber: p.phil_health_number || '',
        permanentAddress: p.permanent_address || '',
        contactNumber: p.contact_number || '',
        emailAddress: p.email_address || '',
        facebookName: p.facebook_name || '',
        personnelType: p.personnel_type || 'Teaching',
        department: p.department || 'Elementary',
        gradeAssignment: p.grade_assignment || '',
        sectionAssignment: p.section_assignment || ''
      };

const mapPersonnelToDb = (p, sid) => ({
  school_id: String(sid || p.schoolId || p.school_id || ''),
  employee_number: p.employeeNumber || '',
  item_number: p.itemNumber || '',
  full_name: p.fullName || '',
  last_name: p.lastName || '',
  first_name: p.firstName || '',
  middle_name: p.middleName || '',
  position: p.position || p.plantillaPosition || 'Teacher I',
  salary_grade: parseInt(p.salaryGrade) || 11,
  step: parseInt(p.step ?? p.stepIncrement) || 1,
  authorized_salary: parseFloat(p.authorizedSalary ?? p.monthlySalary) || 0,
  actual_salary: parseFloat(p.actualSalary ?? p.monthlySalary) || 0,
  monthly_salary: parseFloat(p.monthlySalary ?? p.actualSalary) || 0,
  date_of_original_appointment: p.dateOfOriginalAppointment || p.firstDayOfService || '',
  date_of_latest_appointment: p.dateOfLatestAppointment || p.dateOfLastPromotion || '',
  employment_status: p.employmentStatus || 'Permanent',
  civil_service_eligibility: p.civilServiceEligibility || 'LET',
  years_in_service: p.yearsInService || '',
  sex: p.sex || 'F',
  date_of_birth: p.dateOfBirth || '',
  age: parseInt(p.age) || 0,
  tin: p.tin || '',
  gsis_bp_number: p.gsisBpNumber || p.gsisBpn || '',
  pag_ibig_number: p.pagIbigNumber || '',
  phil_health_number: p.philHealthNumber || '',
  permanent_address: p.permanentAddress || p.residentialAddress || '',
  contact_number: p.contactNumber || '',
  email_address: resolvePersonnelEmail(p, sid || p.schoolId),
  facebook_name: p.facebookName || '',
  personnel_type: p.personnelType || 'Teaching',
  department: p.department || 'Elementary',
  grade_assignment: p.gradeAssignment || p.teachingAssignmentGradeLevel || '',
  section_assignment: p.sectionAssignment || p.teachingAssignmentSection || ''
});

const mapSectionFromDb = (s) => ({
  id: s.id,
  schoolId: s.school_id,
  schoolYear: s.school_year || 'SY 2026-2027',
  gradeLevel: s.grade_level || '',
  sectionName: s.section_name || '',
  maleCount: s.male_count ?? 0,
  femaleCount: s.female_count ?? 0,
  totalCount: s.total_count ?? 0,
  adviserTeacher: s.adviser_teacher || ''
});

const mapSectionToDb = (s, sid) => ({
  school_id: String(sid || s.schoolId || ''),
  school_year: s.schoolYear || 'SY 2026-2027',
  grade_level: s.gradeLevel || 'Grade 1',
  section_name: s.sectionName || '',
  male_count: parseInt(s.maleCount) || 0,
  female_count: parseInt(s.femaleCount) || 0,
  total_count: parseInt(s.totalCount) || (parseInt(s.maleCount) || 0) + (parseInt(s.femaleCount) || 0),
  adviser_teacher: s.adviserTeacher || ''
});

const mapTrendFromDb = (t) => ({
  id: t.id,
  schoolId: t.school_id,
  schoolYear: t.school_year || '',
  maleCount: t.male_count ?? 0,
  femaleCount: t.female_count ?? 0,
  totalCount: t.total_count ?? 0,
  alsCount: t.als_count ?? 0,
  notes: t.notes || '',
  elementaryMale: t.elementary_male,
  elementaryFemale: t.elementary_female,
  elementaryTotal: t.elementary_total,
  jhsMale: t.jhs_male,
  jhsFemale: t.jhs_female,
  jhsTotal: t.jhs_total,
  alsMale: t.als_male,
  alsFemale: t.als_female,
  alsTotal: t.als_total,
  grandTotal: t.grand_total,
  growthRate: t.growth_rate !== null && t.growth_rate !== undefined ? Number(t.growth_rate) : undefined,
  remarks: t.remarks || t.notes || ''
});

const mapTrendToDb = (t, sid) => ({
  school_id: String(sid || t.schoolId || ''),
  school_year: t.schoolYear || '',
  male_count: parseInt(t.maleCount) || 0,
  female_count: parseInt(t.femaleCount) || 0,
  total_count: parseInt(t.totalCount) || 0,
  als_count: parseInt(t.alsCount) || 0,
  notes: t.notes || t.remarks || '',
  elementary_male: t.elementaryMale ?? null,
  elementary_female: t.elementaryFemale ?? null,
  elementary_total: t.elementaryTotal ?? null,
  jhs_male: t.jhsMale ?? null,
  jhs_female: t.jhsFemale ?? null,
  jhs_total: t.jhsTotal ?? null,
  als_male: t.alsMale ?? null,
  als_female: t.alsFemale ?? null,
  als_total: t.alsTotal ?? null,
  grand_total: t.grandTotal ?? t.totalCount ?? 0,
  growth_rate: t.growthRate ?? null,
  remarks: t.remarks || t.notes || ''
});

const mapMovementFromDb = (m) => ({
  id: m.id,
  schoolId: m.school_id,
  employeeNumber: m.employee_number || 'DEPED-HR',
  employeeName: m.employee_name || '',
  position: m.position || '',
  movementType: m.movement_type || '',
  newStation: m.new_station || '',
  effectivityDate: m.effectivity_date || '',
  remarks: m.remarks || '',
  schoolYear: m.school_year || 'SY 2026-2027'
});

const mapMovementToDb = (m, sid) => ({
  school_id: String(sid || m.schoolId || ''),
  employee_number: m.employeeNumber || 'DEPED-HR',
  employee_name: m.employeeName || m.fullName || '',
  position: m.position || m.previousPosition || '',
  movement_type: m.movementType || 'TRANSFERRED',
  new_station: m.newStation || m.newPositionOrStation || '',
  effectivity_date: m.effectivityDate || m.effectiveDate || '',
  remarks: m.remarks || m.reasonOrAuthority || '',
  school_year: m.schoolYear || 'SY 2026-2027'
});

const mapLearnerFromDb = (l) => ({
  id: l.id,
  schoolId: l.school_id,
  lrn: l.lrn || '',
  fullName: l.full_name || '',
  lastName: l.last_name || '',
  firstName: l.first_name || '',
  middleName: l.middle_name || '',
  sex: l.sex || 'Male',
  birthDate: l.birth_date || '',
  age: l.age ?? 0,
  gradeLevel: l.grade_level || 'Grade 1',
  section: l.section || '',
  adviser: l.adviser || '',
  guardianName: l.guardian_name || '',
  guardianContact: l.guardian_contact || '',
  address: l.address || '',
  is4PsBeneficiary: Boolean(l.is_4ps_beneficiary),
  nutritionalStatus: l.nutritional_status || 'Normal',
  enrollmentStatus: l.enrollment_status || 'Enrolled',
  schoolYear: l.school_year || 'SY 2026-2027'
});

const mapLearnerToDb = (l, sid) => ({
  school_id: String(sid || l.schoolId || ''),
  lrn: l.lrn || '',
  full_name: l.fullName || '',
  last_name: l.lastName || '',
  first_name: l.firstName || '',
  middle_name: l.middleName || '',
  sex: l.sex || 'Male',
  birth_date: l.birthDate || '',
  age: parseInt(l.age) || 0,
  grade_level: l.gradeLevel || 'Grade 1',
  section: l.section || '',
  adviser: l.adviser || '',
  guardian_name: l.guardianName || '',
  guardian_contact: l.guardianContact || '',
  address: l.address || '',
  is_4ps_beneficiary: Boolean(l.is4PsBeneficiary),
  nutritional_status: l.nutritionalStatus || 'Normal',
  enrollment_status: l.enrollmentStatus || 'Enrolled',
  school_year: l.schoolYear || 'SY 2026-2027'
});

const mapInventoryFromDb = (i) => ({
  id: i.id,
  schoolId: i.school_id,
  propertyNumber: i.property_number || '',
  itemName: i.item_name || '',
  category: i.category || 'DCP IT Package / Computer',
  quantity: i.quantity ?? 1,
  unit: i.unit || 'Units',
  condition: i.condition || 'Serviceable',
  location: i.location || 'E-Classroom',
  sourceOfFund: i.source_of_fund || 'DepEd Central DCP',
  dateAcquired: i.date_acquired || '',
  estimatedValue: Number(i.estimated_value) || 0,
  custodianPerson: i.custodian_person || ''
});

const mapInventoryToDb = (i, sid) => ({
  school_id: String(sid || i.schoolId || ''),
  property_number: i.propertyNumber || '',
  item_name: i.itemName || '',
  category: i.category || 'DCP IT Package / Computer',
  quantity: parseInt(i.quantity) || 1,
  unit: i.unit || 'Units',
  condition: i.condition || 'Serviceable',
  location: i.location || 'E-Classroom',
  source_of_fund: i.sourceOfFund || 'DepEd Central DCP',
  date_acquired: i.dateAcquired || '',
  estimated_value: parseFloat(i.estimatedValue) || 0,
  custodian_person: i.custodianPerson || ''
});

const mapMooeFromDb = (m) => ({
  id: m.id,
  schoolId: m.school_id,
  monthPeriod: m.month_period || '',
  activityTitle: m.activity_title || '',
  category: m.category || 'Utilities',
  amountAllocated: Number(m.amount_allocated) || 0,
  amountDisbursed: Number(m.amount_disbursed) || 0,
  disbursementDate: m.disbursement_date || '',
  voucherNumber: m.voucher_number || '',
  liquidationStatus: m.liquidation_status || 'Liquidated',
  remarks: m.remarks || ''
});

const mapMooeToDb = (m, sid) => ({
  school_id: String(sid || m.schoolId || ''),
  month_period: m.monthPeriod || '',
  activity_title: m.activityTitle || '',
  category: m.category || 'Utilities',
  amount_allocated: parseFloat(m.amountAllocated) || 0,
  amount_disbursed: parseFloat(m.amountDisbursed) || 0,
  disbursement_date: m.disbursementDate || '',
  voucher_number: m.voucherNumber || '',
  liquidation_status: m.liquidationStatus || 'Liquidated',
  remarks: m.remarks || ''
});

const mapHealthFromDb = (h) => ({
  id: h.id,
  schoolId: h.school_id,
  schoolYear: h.school_year || 'SY 2026-2027',
  baselinePeriod: h.baseline_period || 'Beginning of School Year (BoSY)',
  totalWeighed: h.total_weighed ?? 0,
  normalCount: h.normal_count ?? 0,
  wastedCount: h.wasted_count ?? 0,
  severelyWastedCount: h.severely_wasted_count ?? 0,
  overweightCount: h.overweight_count ?? 0,
  sbfpBeneficiaries: h.sbfp_beneficiaries ?? 0,
  dewormedCount: h.dewormed_count ?? 0,
  fourPsCount: h.four_ps_count ?? 0,
  washFacilitiesStatus: h.wash_facilities_status || 'Complete WASH facilities',
  schoolNurseOrCoordinator: h.school_nurse_or_coordinator || ''
});

const mapHealthToDb = (h, sid) => ({
  school_id: String(sid || h.schoolId || ''),
  school_year: h.schoolYear || 'SY 2026-2027',
  baseline_period: h.baselinePeriod || 'Beginning of School Year (BoSY)',
  total_weighed: parseInt(h.totalWeighed) || 0,
  normal_count: parseInt(h.normalCount) || 0,
  wasted_count: parseInt(h.wastedCount) || 0,
  severely_wasted_count: parseInt(h.severelyWastedCount) || 0,
  overweight_count: parseInt(h.overweightCount) || 0,
  sbfp_beneficiaries: parseInt(h.sbfpBeneficiaries) || 0,
  dewormed_count: parseInt(h.dewormedCount) || 0,
  four_ps_count: parseInt(h.fourPsCount) || 0,
  wash_facilities_status: h.washFacilitiesStatus || 'Complete WASH facilities',
  school_nurse_or_coordinator: h.schoolNurseOrCoordinator || ''
});

const mapFileFromDb = (f) => ({
  id: f.id,
  schoolId: f.school_id,
  category: f.category || 'Photo Documentation',
  title: f.title || '',
  description: f.description || '',
  schoolYear: f.school_year || 'SY 2026-2027',
  activityDate: f.activity_date || '',
  fileUrl: f.file_url || '',
  fileName: f.file_name || '',
  fileType: f.file_type || 'image',
  fileSize: f.file_size || '',
  tags: f.tags || '',
  referenceNumber: f.reference_number || '',
  amount: f.amount !== null && f.amount !== undefined ? Number(f.amount) : null,
  custodianOrUploader: f.custodian_or_uploader || '',
  createdAt: f.created_at || new Date().toISOString()
});

const mapFileToDb = (f, sid) => ({
  school_id: String(sid || f.schoolId || ''),
  category: f.category || 'Photo Documentation',
  title: f.title || '',
  description: f.description || '',
  school_year: f.schoolYear || 'SY 2026-2027',
  activity_date: f.activityDate || '',
  file_url: f.fileUrl || '',
  file_name: f.fileName || '',
  file_type: f.fileType || 'image',
  file_size: f.fileSize || '',
  tags: f.tags || '',
  reference_number: f.referenceNumber || '',
  amount: f.amount !== undefined && f.amount !== '' && f.amount !== null ? parseFloat(f.amount) : null,
  custodian_or_uploader: f.custodianOrUploader || ''
});

const mapServiceEntryFromDb = (e) => ({
  id: e.id,
  serviceRecordId: e.service_record_id,
  schoolId: e.school_id,
  sortOrder: e.sort_order ?? 1,
  dateFrom: e.date_from || '',
  dateTo: e.date_to || '',
  designation: e.designation || '',
  status: e.status || '',
  salary: e.salary ?? '',
  officeEntityDiv: e.office_entity_div || '',
  leaveAbsWop: e.leave_abs_wop || 'None',
  separationDate: e.separation_date || 'None',
  separationCause: e.separation_cause || 'None',
  remarks: e.remarks || ''
});

const mapServiceEntryToDb = (e, recordId, sid) => ({
  service_record_id: recordId || e.serviceRecordId,
  school_id: String(sid || e.schoolId || ''),
  sort_order: parseInt(e.sortOrder) || 1,
  date_from: e.dateFrom || '',
  date_to: e.dateTo || '',
  designation: e.designation || '',
  status: e.status || '',
  salary: e.salary !== undefined && e.salary !== null ? String(e.salary) : '',
  office_entity_div: e.officeEntityDiv || '',
  leave_abs_wop: e.leaveAbsWop || 'None',
  separation_date: e.separationDate || 'None',
  separation_cause: e.separationCause || 'None',
  remarks: e.remarks || ''
});

const mapServiceRecordFromDb = (r, entries = []) => ({
  id: r.id,
  schoolId: r.school_id,
  personnelId: r.personnel_id ?? null,
  employeeName: r.employee_name || '',
  maidenName: r.maiden_name || '',
  birthDate: r.birth_date || '',
  birthPlace: r.birth_place || '',
  firstDayOfService: r.first_day_of_service || '',
  tin: r.tin || '',
  gsisBpNumber: r.gsis_bp_number || '',
  employeeNumber: r.employee_number || '',
  certifiedCorrectName: r.certified_correct_name || '',
  certifiedCorrectTitle: r.certified_correct_title || '',
  certifiedByName: r.certified_by_name || '',
  certifiedByTitle: r.certified_by_title || '',
  notedByName: r.noted_by_name || '',
  notedByTitle: r.noted_by_title || '',
  updatedAt: r.updated_at || new Date().toISOString(),
  entries: entries.map(mapServiceEntryFromDb)
});

const mapServiceRecordToDb = (r, sid) => ({
  school_id: String(sid || r.schoolId || ''),
  personnel_id: r.personnelId ? parseInt(r.personnelId) : null,
  employee_name: r.employeeName || '',
  maiden_name: r.maidenName || '',
  birth_date: r.birthDate || '',
  birth_place: r.birthPlace || '',
  first_day_of_service: r.firstDayOfService || '',
  tin: r.tin || '',
  gsis_bp_number: r.gsisBpNumber || '',
  employee_number: r.employeeNumber || '',
  certified_correct_name: r.certifiedCorrectName || '',
  certified_correct_title: r.certifiedCorrectTitle || '',
  certified_by_name: r.certifiedByName || '',
  certified_by_title: r.certifiedByTitle || '',
  noted_by_name: r.notedByName || '',
  noted_by_title: r.notedByTitle || '',
  updated_at: new Date().toISOString()
});

const mapLeaveBalanceFromDb = (r) => ({
  id: r.id,
  schoolId: r.school_id,
  personnelId: r.personnel_id || null,
  employeeKey: r.employee_key || r.employee_name || '',
  employeeName: r.employee_name || r.employee_key || '',
  position: r.position || '',
  personnelGroup: r.personnel_group || 'Non-Teaching',
  monthlySalary: Number(r.monthly_salary ?? 0),
  vlEarned: Number(r.vl_earned ?? 0),
  slEarned: Number(r.sl_earned ?? 0),
  serviceCredits: Number(r.service_credits ?? 0),
  wellnessQuota: Number(r.wellness_quota ?? 5),
  splQuota: Number(r.spl_quota ?? 3),
  forcedLeaveQuota: Number(r.forced_leave_quota ?? 5),
  calamityQuota: Number(r.calamity_quota ?? 5),
  asOfDate: r.as_of_date || '',
  lastAccrualMonth: r.last_accrual_month || '',
  remarks: r.remarks || '',
  updatedAt: r.updated_at || new Date().toISOString()
});

const mapLeaveBalanceToDb = (b, sid) => ({
  school_id: String(sid || b.schoolId || ''),
  personnel_id: b.personnelId ? parseInt(b.personnelId) : null,
  employee_key: String(b.employeeKey || b.employeeName || '').trim().toUpperCase(),
  employee_name: String(b.employeeName || b.employeeKey || '').trim(),
  position: b.position || '',
  personnel_group: b.personnelGroup || 'Non-Teaching',
  monthly_salary: Number(b.monthlySalary ?? 0),
  vl_earned: Number(b.vlEarned ?? 0),
  sl_earned: Number(b.slEarned ?? 0),
  service_credits: Number(b.serviceCredits ?? 0),
  wellness_quota: Number(b.wellnessQuota ?? 5),
  spl_quota: Number(b.splQuota ?? 3),
  forced_leave_quota: Number(b.forcedLeaveQuota ?? 5),
  calamity_quota: Number(b.calamityQuota ?? 5),
  as_of_date: b.asOfDate || '',
  last_accrual_month: b.lastAccrualMonth || '',
  remarks: b.remarks || '',
  updated_at: new Date().toISOString()
});

const mapLeaveAppFromDb = (r) => ({
  id: r.id,
  schoolId: r.school_id,
  personnelId: r.personnel_id || null,
  employeeKey: r.employee_key || '',
  officeDepartment: r.office_department || '',
  lastName: r.last_name || '',
  firstName: r.first_name || '',
  middleName: r.middle_name || '',
  dateOfFiling: r.date_of_filing || '',
  position: r.position || '',
  salary: Number(r.salary ?? 0),
  personnelGroup: r.personnel_group || 'Non-Teaching',
  leaveType: r.leave_type || 'Vacation Leave',
  leaveDetailsType: r.leave_details_type || 'Within the Philippines',
  leaveDetailsSpecify: r.leave_details_specify || '',
  workingDaysApplied: Number(r.working_days_applied ?? 1),
  inclusiveDates: r.inclusive_dates || '',
  commutation: r.commutation || 'Not Requested',
  certAsOfDate: r.cert_as_of_date || '',
  vlTotalEarned: Number(r.vl_total_earned ?? 0),
  vlLessThisApp: Number(r.vl_less_this_app ?? 0),
  vlBalance: Number(r.vl_balance ?? 0),
  slTotalEarned: Number(r.sl_total_earned ?? 0),
  slLessThisApp: Number(r.sl_less_this_app ?? 0),
  slBalance: Number(r.sl_balance ?? 0),
  recommendation: r.recommendation || 'For approval',
  disapprovalReason: r.disapproval_reason || '',
  approvedDaysWithPay: Number(r.approved_days_with_pay ?? 0),
  approvedDaysWithoutPay: Number(r.approved_days_without_pay ?? 0),
  approvedOthersSpecify: r.approved_others_specify || '',
  status: r.status || 'Pending',
  certifyingOfficerName: r.certifying_officer_name || '',
  certifyingOfficerTitle: r.certifying_officer_title || 'Administrative Officer II',
  recommendingOfficerName: r.recommending_officer_name || '',
  recommendingOfficerTitle: r.recommending_officer_title || 'Principal III',
  approvingOfficerName: r.approving_officer_name || '',
  approving_officer_title: undefined,
  approvingOfficerTitle: r.approving_officer_title || 'Assistant Schools Division Superintendent',
  createdAt: r.created_at || new Date().toISOString(),
  updatedAt: r.updated_at || new Date().toISOString()
});

const mapLeaveAppToDb = (a, sid) => ({
  school_id: String(sid || a.schoolId || ''),
  personnel_id: a.personnelId ? parseInt(a.personnelId) : null,
  employee_key: String(
    a.employeeKey ||
      `${String(a.lastName || '').trim()}, ${String(a.firstName || '').trim()}${a.middleName ? ' ' + String(a.middleName).trim() : ''}`
  )
    .trim()
    .toUpperCase(),
  office_department: a.officeDepartment || '',
  last_name: a.lastName || '',
  first_name: a.firstName || '',
  middle_name: a.middleName || '',
  date_of_filing: a.dateOfFiling || '',
  position: a.position || '',
  salary: Number(a.salary ?? 0),
  personnel_group: a.personnelGroup || 'Non-Teaching',
  leave_type: a.leaveType || 'Vacation Leave',
  leave_details_type: a.leaveDetailsType || 'Within the Philippines',
  leave_details_specify: a.leaveDetailsSpecify || '',
  working_days_applied: Number(a.workingDaysApplied ?? 1),
  inclusive_dates: a.inclusiveDates || '',
  commutation: a.commutation || 'Not Requested',
  cert_as_of_date: a.certAsOfDate || '',
  vl_total_earned: Number(a.vlTotalEarned ?? 0),
  vl_less_this_app: Number(a.vlLessThisApp ?? 0),
  vl_balance: Number(a.vlBalance ?? 0),
  sl_total_earned: Number(a.slTotalEarned ?? 0),
  sl_less_this_app: Number(a.slLessThisApp ?? 0),
  sl_balance: Number(a.slBalance ?? 0),
  recommendation: a.recommendation || 'For approval',
  disapproval_reason: a.disapprovalReason || '',
  approved_days_with_pay: Number(a.approvedDaysWithPay ?? 0),
  approved_days_without_pay: Number(a.approvedDaysWithoutPay ?? 0),
  approved_others_specify: a.approvedOthersSpecify || '',
  status: a.status || 'Pending',
  certifying_officer_name: a.certifyingOfficerName || '',
  certifying_officer_title: a.certifyingOfficerTitle || 'Administrative Officer II',
  recommending_officer_name: a.recommendingOfficerName || '',
  recommending_officer_title: a.recommendingOfficerTitle || 'Principal III',
  approving_officer_name: a.approvingOfficerName || '',
  approving_officer_title: a.approvingOfficerTitle || 'Assistant Schools Division Superintendent',
  updated_at: new Date().toISOString()
});

// ==========================================
// SUPABASE HEALTH CHECK & AUTOMATIC INITIAL SEED
// ==========================================
let _seedPromise = null;
let _schemaCheckedReady = null;

export async function probeSupabaseStatus() {
  if (!isSupabaseConfigured || !supabase) {
    return { configured: false, schemaReady: false, seeded: false };
  }
  try {
    const [pRes, srRes, sRes] = await Promise.all([
      supabase.from('school_personnel').select('id', { count: 'exact' }).limit(1),
      supabase.from('service_records').select('id', { count: 'exact' }).limit(1),
      supabase.from('district_schools').select('id', { count: 'exact' }).limit(1)
    ]);
    if (pRes.error || srRes.error || sRes.error) {
      const err = pRes.error || srRes.error || sRes.error;
      _schemaCheckedReady = false;
      return {
        configured: true,
        schemaReady: !isSchemaMissingError(err),
        seeded: false,
        error: err.message
      };
    }
    _schemaCheckedReady = true;
    const pCount = pRes.count ?? 0;
    const srCount = srRes.count ?? 0;
    return {
      configured: true,
      schemaReady: true,
      seeded: pCount > 0 && srCount > 0,
      counts: {
        schools: sRes.count ?? 0,
        personnel: pCount,
        serviceRecords: srCount
      }
    };
  } catch (err) {
    return { configured: true, schemaReady: false, seeded: false, error: err.message };
  }
}

export async function ensureSupabaseSeeded(defaultUsers = [], force = false) {
  if (!isSupabaseConfigured || !supabase) return { seeded: false };
  if (_seedPromise && !force) return _seedPromise;

  _seedPromise = (async () => {
    const status = await probeSupabaseStatus();
    if (!status.schemaReady) {
      return { seeded: false, schemaReady: false, error: status.error };
    }

    // 1. Ensure core active schools exist in district_schools
    const schoolsToEnsure = seededData.schools || [];
    if (schoolsToEnsure.length > 0) {
      const existingSchools = assertSbOk(
        await supabase.from('district_schools').select('school_id'),
        'Check district_schools'
      );
      const existingIds = new Set((existingSchools || []).map((x) => String(x.school_id)));
      const missingSchools = schoolsToEnsure
        .filter((s) => !existingIds.has(String(s.schoolId || s.school_id)))
        .map(mapSchoolToDb);
      if (missingSchools.length > 0) {
        assertSbOk(
          await supabase.from('district_schools').insert(missingSchools),
          'Seed district_schools'
        );
      }
    }

    // 2. Seed Personnel & build oldId -> newId map
    const pCheck = assertSbOk(
      await supabase.from('school_personnel').select('id', { count: 'exact' }).limit(1),
      'Check school_personnel'
    );
    const { count: currentPCount } = await supabase
      .from('school_personnel')
      .select('id', { count: 'exact' }).limit(1);
    let personnelIdMap = new Map();
    if ((currentPCount ?? 0) === 0 && (seededData.personnel || []).length > 0) {
      const oldPersonnel = seededData.personnel || [];
      const payload = oldPersonnel.map((p) => mapPersonnelToDb(p, p.schoolId));
      const insertedP = assertSbOk(
        await supabase.from('school_personnel').insert(payload).select('id, school_id, full_name, employee_number'),
        'Seed school_personnel'
      );
      oldPersonnel.forEach((orig, idx) => {
        if (insertedP[idx]) personnelIdMap.set(orig.id, insertedP[idx].id);
      });
    } else if ((currentPCount ?? 0) > 0) {
      const existingP = assertSbOk(
        await supabase.from('school_personnel').select('id, school_id, full_name, employee_number'),
        'Read existing personnel'
      );
      for (const orig of seededData.personnel || []) {
        const match = existingP.find(
          (x) =>
            String(x.school_id) === String(orig.schoolId) &&
            ((orig.employeeNumber && String(x.employee_number) === String(orig.employeeNumber)) ||
              String(x.full_name || '').toLowerCase() === String(orig.fullName || '').toLowerCase())
        );
        if (match) personnelIdMap.set(orig.id, match.id);
      }
    }

    // 3. Seed Users (PSDS + School Heads + every Personnel login)
    const usersCheck = await supabase.from('users').select('email, school_id, role');
    if (!usersCheck.error) {
      const existingEmails = new Set((usersCheck.data || []).map((u) => cleanStr(u.email).toLowerCase()));
      const candidates = [...defaultUsers];
      for (const p of seededData.personnel || []) {
        const sid = String(p.schoolId);
        const email = resolvePersonnelEmail(p, sid);
        candidates.push({
          email,
          password: `deped${sid}`,
          role: 'School Personnel',
          schoolId: sid,
          name: p.fullName
        });
      }
      const uniqueNewUsers = [];
      for (const u of candidates) {
        const em = cleanStr(u.email).toLowerCase();
        if (!em || existingEmails.has(em)) continue;
        existingEmails.add(em);
        uniqueNewUsers.push({
          username: em,
          email: em,
          password: u.password,
          password_hash: u.password,
          role: u.role || 'School Personnel',
          school_id: u.schoolId || '',
          name: u.name || em,
          full_name: u.name || em,
          is_verified: true,
          is_active: true
        });
      }
      if (uniqueNewUsers.length > 0) {
        assertSbOk(await supabase.from('users').insert(uniqueNewUsers), 'Seed users');
      }
    }

    // 4. Seed Service Records & Entries
    const { count: currentSrCount } = await supabase
      .from('service_records')
      .select('id', { count: 'exact' }).limit(1);
    if ((currentSrCount ?? 0) === 0 && (seededData.serviceRecords || []).length > 0) {
      const srList = seededData.serviceRecords || [];
      const srHeaders = srList.map((r) =>
        mapServiceRecordToDb(
          { ...r, personnelId: r.personnelId ? personnelIdMap.get(r.personnelId) || r.personnelId : null },
          r.schoolId
        )
      );
      const insertedHeaders = assertSbOk(
        await supabase.from('service_records').insert(srHeaders).select('id, school_id, employee_name'),
        'Seed service_records'
      );
      const allEntries = [];
      srList.forEach((origRec, idx) => {
        const newHeader = insertedHeaders[idx];
        if (!newHeader) return;
        (origRec.entries || []).forEach((e, eIdx) => {
          allEntries.push(mapServiceEntryToDb({ ...e, sortOrder: e.sortOrder || eIdx + 1 }, newHeader.id, origRec.schoolId));
        });
      });
      for (let i = 0; i < allEntries.length; i += 100) {
        assertSbOk(
          await supabase.from('service_record_entries').insert(allEntries.slice(i, i + 100)),
          'Seed service_record_entries'
        );
      }
    }

    // 5. Seed Remaining School Modules if empty
    const seedIfEmpty = async (table, rows, mapper) => {
      if (!rows || rows.length === 0) return;
      const { count, error } = await supabase.from(table).select('id', { count: 'exact' }).limit(1);
      if (error || (count ?? 0) > 0) return;
      const mapped = rows.map((r) => mapper(r, r.schoolId || r.school_id));
      assertSbOk(await supabase.from(table).insert(mapped), `Seed ${table}`);
    };

    await seedIfEmpty('class_sections', seededData.sections, mapSectionToDb);
    await seedIfEmpty('enrollment_trends', seededData.trends, mapTrendToDb);
    await seedIfEmpty('personnel_movements', seededData.movements, mapMovementToDb);
    await seedIfEmpty('learners', seededData.learners, mapLearnerToDb);
    await seedIfEmpty('inventory_items', seededData.inventory, mapInventoryToDb);
    await seedIfEmpty('mooe_disbursals', seededData.mooe, mapMooeToDb);
    await seedIfEmpty('health_records', seededData.health, mapHealthToDb);
    await seedIfEmpty('school_files', seededData.files, mapFileToDb);

    void pCheck;
    return { seeded: true, schemaReady: true };
  })();

  try {
    return await _seedPromise;
  } finally {
    _seedPromise = null;
  }
}

// Helper for api.js: ensures Supabase queries only fail gracefully on schema/network gaps
async function requireReadyTable(fn) {
  if (!isSupabaseConfigured || !supabase) {
    throw new SupabaseFallbackError('Supabase not configured', 'config');
  }
  return fn();
}

// ==========================================
// SUPABASE AUTH & ACCOUNTS
// ==========================================
export async function sbLogin(email, password, expectedSchoolId = null, defaultUsers = []) {
  return requireReadyTable(async () => {
    await ensureSupabaseSeeded(defaultUsers).catch(() => {});
    const cleanId = cleanStr(email).toLowerCase();
    const [uRes, pRes] = await Promise.all([
      supabase.from('users').select('*'),
      supabase.from('school_personnel').select('*')
    ]);
    const users = assertSbOk(uRes, 'Auth users query') || [];
    const personnelList = pRes.error ? [] : (pRes.data || []).map(mapPersonnelFromDb);

    let matchUser = null;
    let matchPerson = null;

    if (expectedSchoolId) {
      matchPerson = personnelList.find((p) => {
        if (String(p.schoolId) !== String(expectedSchoolId)) return false;
        const pEmail = resolvePersonnelEmail(p, p.schoolId);
        const pEmp = cleanStr(p.employeeNumber).toLowerCase();
        return pEmail === cleanId || (pEmp && pEmp === cleanId);
      });

      if (matchPerson) {
        const pEmail = resolvePersonnelEmail(matchPerson, expectedSchoolId);
        const u = users.find(
          (x) => cleanStr(x.email).toLowerCase() === pEmail && String(x.school_id || '') === String(expectedSchoolId)
        );
        const expectedPwd = u ? (u.password || u.password_hash) : `deped${expectedSchoolId}`;
        if (expectedPwd === password) {
          matchUser = u || {
            id: `p-${matchPerson.id}`,
            email: pEmail,
            role: 'School Personnel',
            school_id: expectedSchoolId,
            name: matchPerson.fullName,
            is_verified: true
          };
        }
      }

      if (!matchUser) {
        matchUser = users.find(
          (u) =>
            String(u.school_id || '') === String(expectedSchoolId) &&
            cleanStr(u.email).toLowerCase() === cleanId &&
            (u.password || u.password_hash) === password
        );
      }

      if (!matchUser) {
        const belongsElsewhere =
          users.some(
            (u) => cleanStr(u.email).toLowerCase() === cleanId && String(u.school_id || '') !== String(expectedSchoolId)
          ) ||
          personnelList.some((p) => {
            if (String(p.schoolId) === String(expectedSchoolId)) return false;
            const pEmail = resolvePersonnelEmail(p, p.schoolId);
            const pEmp = cleanStr(p.employeeNumber).toLowerCase();
            return pEmail === cleanId || (pEmp && pEmp === cleanId);
          });
        if (belongsElsewhere) {
          throw new Error(
            `Access denied: These credentials belong to another school or administrator account and cannot sign into School ID ${expectedSchoolId}.`
          );
        }
        throw new Error(`Invalid credentials for School ID ${expectedSchoolId}.`);
      }
    } else {
      matchUser = users.find(
        (u) => cleanStr(u.email).toLowerCase() === cleanId && (u.password || u.password_hash) === password
      );
      if (!matchUser) {
        matchPerson = personnelList.find((p) => {
          const pEmail = resolvePersonnelEmail(p, p.schoolId);
          const pEmp = cleanStr(p.employeeNumber).toLowerCase();
          return pEmail === cleanId || (pEmp && pEmp === cleanId);
        });
        if (matchPerson) {
          const pSid = String(matchPerson.schoolId);
          const pEmail = resolvePersonnelEmail(matchPerson, pSid);
          const u = users.find(
            (x) => cleanStr(x.email).toLowerCase() === pEmail && String(x.school_id || '') === pSid
          );
          const expectedPwd = u ? (u.password || u.password_hash) : `deped${pSid}`;
          if (expectedPwd === password) {
            matchUser = u || {
              id: `p-${matchPerson.id}`,
              email: pEmail,
              role: 'School Personnel',
              school_id: pSid,
              name: matchPerson.fullName,
              is_verified: true
            };
          }
        }
      } else if (matchUser.school_id) {
        matchPerson = personnelList.find(
          (p) =>
            String(p.schoolId) === String(matchUser.school_id) &&
            resolvePersonnelEmail(p, matchUser.school_id) === cleanStr(matchUser.email).toLowerCase()
        );
      }

      if (!matchUser) {
        throw new Error('Invalid administrator or school credentials.');
      }
    }

    const sid = String(matchUser.school_id || '');
    return {
      id: matchUser.id,
      email: matchUser.email,
      role: matchUser.role,
      name: matchUser.name || matchUser.full_name || matchUser.email,
      position: matchPerson?.position || matchUser.role,
      employeeNumber: matchPerson?.employeeNumber || '',
      isVerified: matchUser.is_verified ?? true,
      school_id: sid,
      schoolId: sid
    };
  });
}

export async function sbSyncPersonnelUser(person, explicitPassword = null) {
  const sid = String(person.schoolId || person.school_id || '');
  const email = resolvePersonnelEmail(person, sid);
  const existing = await supabase.from('users').select('*').ilike('email', email).limit(1);
  if (existing.error) return;
  const matched = existing.data?.[0];
  const pwd = explicitPassword && explicitPassword.trim() ? explicitPassword.trim() : matched?.password || matched?.password_hash || `deped${sid}`;
  if (matched) {
    await supabase
      .from('users')
      .update({
        password: pwd,
        password_hash: pwd,
        school_id: sid,
        name: person.fullName || matched.name,
        full_name: person.fullName || matched.full_name,
        is_verified: true
      })
      .eq('id', matched.id);
  } else {
    await supabase.from('users').insert({
      username: email,
      email,
      password: pwd,
      password_hash: pwd,
      role: 'School Personnel',
      school_id: sid,
      name: person.fullName || email,
      full_name: person.fullName || email,
      is_verified: true,
      is_active: true
    });
  }
}

export async function sbGetStaffAccounts(schoolId) {
  return requireReadyTable(async () => {
    const [pRes, uRes] = await Promise.all([
      supabase.from('school_personnel').select('*').eq('school_id', String(schoolId)).order('full_name'),
      supabase.from('users').select('*').eq('school_id', String(schoolId))
    ]);
    const staff = (assertSbOk(pRes, 'Fetch staff accounts') || []).map(mapPersonnelFromDb);
    const users = assertSbOk(uRes, 'Fetch staff users') || [];
    const defaultPwd = `deped${schoolId}`;
    return staff.map((p) => {
      const loginEmail = resolvePersonnelEmail(p, schoolId);
      const matched = users.find((u) => cleanStr(u.email).toLowerCase() === loginEmail);
      const pwd = matched ? matched.password || matched.password_hash : defaultPwd;
      return {
        personnelId: p.id,
        schoolId,
        fullName: p.fullName,
        employeeNumber: p.employeeNumber || '',
        position: p.position || 'Teacher I',
        department: p.department || 'Elementary',
        loginEmail,
        defaultPassword: defaultPwd,
        hasCustomPassword: Boolean(matched && pwd !== defaultPwd)
      };
    });
  });
}

export async function sbUpdateStaffPassword(schoolId, personnelId, password) {
  return requireReadyTable(async () => {
    const res = assertSbOk(
      await supabase.from('school_personnel').select('*').eq('id', personnelId).eq('school_id', String(schoolId)).limit(1),
      'Lookup personnel'
    );
    const person = res?.[0] ? mapPersonnelFromDb(res[0]) : null;
    if (!person) throw new Error('Personnel not found in this school.');
    await sbSyncPersonnelUser(person, password.trim());
    return {
      message: `Login password updated for ${person.fullName}.`,
      loginEmail: resolvePersonnelEmail(person, schoolId)
    };
  });
}

// ==========================================
// SCHOOLS, PSDS, CONTENT & SCHOOL MODULES
// ==========================================
export async function sbGetSchools() {
  return requireReadyTable(async () => {
    const data = assertSbOk(
      await supabase.from('district_schools').select('*').order('name'),
      'Load schools'
    );
    return (data || []).map(mapSchoolFromDb);
  });
}

export async function sbSaveSchool(schoolData, isAdminActor) {
  return requireReadyTable(async () => {
    const sid = String(schoolData.schoolId || schoolData.school_id || '').trim();
    const existing = assertSbOk(
      await supabase.from('district_schools').select('*').eq('school_id', sid).limit(1),
      'Check school'
    );
    if (!existing?.[0] && !isAdminActor) {
      throw new Error('Only the District Superintendent can register new schools.');
    }
    const dbRow = mapSchoolToDb(schoolData);
    let saved;
    if (existing?.[0]) {
      saved = assertSbOk(
        await supabase.from('district_schools').update(dbRow).eq('school_id', sid).select().single(),
        'Update school'
      );
    } else {
      saved = assertSbOk(
        await supabase.from('district_schools').insert(dbRow).select().single(),
        'Insert school'
      );
    }
    if (isAdminActor && schoolData.loginEmail && schoolData.loginPassword) {
      const cleanEmail = cleanStr(schoolData.loginEmail).toLowerCase();
      const uRes = await supabase.from('users').select('id').ilike('email', cleanEmail).limit(1);
      const uRow = {
        username: cleanEmail,
        email: cleanEmail,
        password: schoolData.loginPassword,
        password_hash: schoolData.loginPassword,
        role: 'School Head',
        school_id: sid,
        name: dbRow.principal || `School Head (${sid})`,
        full_name: dbRow.principal || `School Head (${sid})`,
        is_verified: true,
        is_active: true
      };
      if (uRes.data?.[0]) {
        await supabase.from('users').update(uRow).eq('id', uRes.data[0].id);
      } else {
        await supabase.from('users').insert(uRow);
      }
    }
    return mapSchoolFromDb(saved);
  });
}

export async function sbDeleteSchool(schoolId) {
  return requireReadyTable(async () => {
    assertSbOk(await supabase.from('district_schools').delete().eq('school_id', String(schoolId)), 'Delete school');
  });
}

export async function sbGetPsdsProfile() {
  return requireReadyTable(async () => {
    const data = assertSbOk(await supabase.from('psds_profile').select('*').limit(1), 'Load PSDS profile');
    const d = data?.[0];
    if (!d) return null;
    return { name: d.name, title: d.title, bio: d.bio, achievements: d.achievements, photoUrl: d.photo_url || '' };
  });
}

export async function sbSavePsdsProfile(profileData) {
  return requireReadyTable(async () => {
    const existing = assertSbOk(await supabase.from('psds_profile').select('id').limit(1), 'Check PSDS profile');
    const row = {
      district_id: 'umingan-district',
      name: profileData.name || '',
      title: profileData.title || 'Public Schools District Supervisor',
      bio: profileData.bio || '',
      achievements: profileData.achievements || '',
      photo_url: profileData.photoUrl ?? profileData.photo_url ?? '',
      updated_at: new Date().toISOString()
    };
    if (existing?.[0]) {
      return assertSbOk(
        await supabase.from('psds_profile').update(row).eq('id', existing[0].id).select().single(),
        'Update PSDS profile'
      );
    }
    return assertSbOk(await supabase.from('psds_profile').insert(row).select().single(), 'Insert PSDS profile');
  });
}

export async function sbGetPsdsAchievements() {
  return requireReadyTable(async () => {
    const data = assertSbOk(
      await supabase.from('psds_achievements').select('*').order('created_at', { ascending: false }),
      'Load PSDS achievements'
    );
    return (data || []).map((a) => ({
      id: a.id,
      category: a.category,
      title: a.title,
      description: a.description,
      file_url: a.file_url,
      created_at: a.created_at
    }));
  });
}

export async function sbSavePsdsAchievement(data) {
  return requireReadyTable(async () => {
    const row = {
      district_id: 'umingan-district',
      category: data.category || 'Awards',
      title: data.title || '',
      description: data.description || '',
      file_url: data.fileUrl || data.file_url || ''
    };
    const saved = assertSbOk(
      await supabase.from('psds_achievements').insert(row).select().single(),
      'Save PSDS achievement'
    );
    return {
      id: saved.id,
      category: saved.category,
      title: saved.title,
      description: saved.description,
      file_url: saved.file_url,
      created_at: saved.created_at
    };
  });
}

export async function sbDeletePsdsAchievement(id) {
  return requireReadyTable(async () => {
    assertSbOk(await supabase.from('psds_achievements').delete().eq('id', id), 'Delete PSDS achievement');
  });
}

export async function sbGetDocuments(schoolId, category) {
  return requireReadyTable(async () => {
    let q = supabase.from('psds_documents').select('*').order('created_at', { ascending: false });
    if (schoolId && schoolId !== 'ALL') q = q.eq('school_id', String(schoolId));
    if (category) q = q.eq('category', category);
    const data = assertSbOk(await q, 'Load documents');
    return (data || []).map((d) => ({
      id: d.id,
      school_id: d.school_id,
      category: d.category,
      title: d.title,
      description: d.description,
      file_url: d.file_url,
      created_at: d.created_at
    }));
  });
}

export async function sbSaveDocument(data) {
  return requireReadyTable(async () => {
    const row = {
      district_id: 'umingan-district',
      school_id: String(data.school_id || data.schoolId || ''),
      category: data.category || '📥 SCHOOL SUBMISSIONS',
      title: data.title || '',
      description: data.description || '',
      file_url: data.fileUrl || data.file_url || ''
    };
    const saved = assertSbOk(await supabase.from('psds_documents').insert(row).select().single(), 'Save document');
    return { ...saved, school_id: saved.school_id, file_url: saved.file_url };
  });
}

export async function sbGetDocumentById(id) {
  return requireReadyTable(async () => {
    const res = assertSbOk(await supabase.from('psds_documents').select('*').eq('id', id).limit(1), 'Get document');
    return res?.[0] || null;
  });
}

export async function sbDeleteDocument(id) {
  return requireReadyTable(async () => {
    assertSbOk(await supabase.from('psds_documents').delete().eq('id', id), 'Delete document');
  });
}

export async function sbGetPosts(schoolId, moduleType, limit = 20) {
  return requireReadyTable(async () => {
    let q = supabase.from('school_posts').select('*').order('created_at', { ascending: false }).limit(limit || 20);
    if (schoolId) q = q.eq('school_id', String(schoolId));
    if (moduleType) q = q.eq('module_type', moduleType);
    const data = assertSbOk(await q, 'Load posts');
    return data || [];
  });
}

export async function sbSavePost(id, payload, schoolId) {
  return requireReadyTable(async () => {
    const row = {
      school_id: String(schoolId || payload.schoolId || ''),
      module_type: payload.moduleType || payload.module_type || 'news',
      title: payload.title || '',
      description: payload.description || '',
      file_url: payload.fileUrl || payload.file_url || ''
    };
    if (id) {
      return assertSbOk(
        await supabase.from('school_posts').update(row).eq('id', id).select().single(),
        'Update post'
      );
    }
    return assertSbOk(await supabase.from('school_posts').insert(row).select().single(), 'Insert post');
  });
}

export async function sbGetById(table, id) {
  return requireReadyTable(async () => {
    const res = assertSbOk(await supabase.from(table).select('*').eq('id', id).limit(1), `Lookup ${table}`);
    return res?.[0] || null;
  });
}

export async function sbDeleteById(table, id) {
  return requireReadyTable(async () => {
    assertSbOk(await supabase.from(table).delete().eq('id', id), `Delete ${table}`);
  });
}

export async function sbGetTeachers(schoolId) {
  return requireReadyTable(async () => {
    let q = supabase.from('school_teachers').select('*');
    if (schoolId) q = q.eq('school_id', String(schoolId));
    return assertSbOk(await q, 'Load teachers') || [];
  });
}

export async function sbSaveTeacher(data, schoolId) {
  return requireReadyTable(async () => {
    const row = {
      school_id: String(schoolId || data.schoolId || data.school_id || ''),
      name: data.name || '',
      position: data.position || 'Teacher I',
      major: data.major || '',
      email: data.email || '',
      photo_url: data.photoUrl || data.photo_url || ''
    };
    return assertSbOk(await supabase.from('school_teachers').insert(row).select().single(), 'Save teacher');
  });
}

export async function sbGetMonitoring(schoolId) {
  return requireReadyTable(async () => {
    const res = assertSbOk(
      await supabase.from('school_monitoring').select('*').eq('school_id', String(schoolId)).limit(1),
      'Load monitoring'
    );
    const d = res?.[0];
    if (!d) return null;
    return {
      male_students: d.male_students ?? 285,
      female_students: d.female_students ?? 264,
      attendance_rate: d.attendance_rate ?? 96.8,
      academic_performance: d.academic_performance ?? 89.2
    };
  });
}

export async function sbSaveMonitoring(schoolId, data) {
  return requireReadyTable(async () => {
    const sid = String(schoolId);
    const existing = assertSbOk(
      await supabase.from('school_monitoring').select('id').eq('school_id', sid).limit(1),
      'Check monitoring'
    );
    const row = {
      school_id: sid,
      male_students: parseInt(data.male_students) || 0,
      female_students: parseInt(data.female_students) || 0,
      attendance_rate: parseFloat(data.attendance_rate) || 0,
      academic_performance: parseFloat(data.academic_performance) || 0
    };
    if (existing?.[0]) {
      await supabase.from('school_monitoring').update(row).eq('id', existing[0].id);
    } else {
      await supabase.from('school_monitoring').insert(row);
    }
    return row;
  });
}

// ==========================================
// PER-SCHOOL DATABASE MODULES
// ==========================================
async function sbGetBySchool(table, schoolId, mapper, orderCol = 'id', ascending = true) {
  return requireReadyTable(async () => {
    const data = assertSbOk(
      await supabase.from(table).select('*').eq('school_id', String(schoolId)).order(orderCol, { ascending }),
      `Load ${table}`
    );
    return (data || []).map(mapper);
  });
}

async function sbSaveScoped(table, id, rowObj, mapper) {
  return requireReadyTable(async () => {
    if (id) {
      const saved = assertSbOk(
        await supabase.from(table).update(rowObj).eq('id', id).select().single(),
        `Update ${table}`
      );
      return mapper(saved);
    }
    const saved = assertSbOk(
      await supabase.from(table).insert(rowObj).select().single(),
      `Insert ${table}`
    );
    return mapper(saved);
  });
}

export const sbGetPersonnel = (schoolId) => sbGetBySchool('school_personnel', schoolId, mapPersonnelFromDb, 'id', true);
export const sbSavePersonnel = async (schoolId, data) => {
  const row = mapPersonnelToDb(data, schoolId);
  const saved = await sbSaveScoped('school_personnel', data.id, row, mapPersonnelFromDb);
  await sbSyncPersonnelUser(saved, data.loginPassword);
  return saved;
};
export const sbDeletePersonnelAndUser = async (id, verifyAccessFn) => {
  return requireReadyTable(async () => {
    const rec = await sbGetById('school_personnel', id);
    if (!rec) return;
    if (verifyAccessFn) verifyAccessFn(rec.school_id);
    const pEmail = resolvePersonnelEmail(rec, rec.school_id);
    await supabase
      .from('users')
      .delete()
      .eq('school_id', String(rec.school_id))
      .eq('role', 'School Personnel')
      .ilike('email', pEmail);
    assertSbOk(await supabase.from('school_personnel').delete().eq('id', id), 'Delete personnel');
  });
};

export const sbGetSections = (schoolId) => sbGetBySchool('class_sections', schoolId, mapSectionFromDb, 'id', true);
export const sbSaveSection = (schoolId, data) => sbSaveScoped('class_sections', data.id, mapSectionToDb(data, schoolId), mapSectionFromDb);

export const sbGetTrends = (schoolId) => sbGetBySchool('enrollment_trends', schoolId, mapTrendFromDb, 'school_year', true);
export const sbSaveTrend = (schoolId, data) => sbSaveScoped('enrollment_trends', data.id, mapTrendToDb(data, schoolId), mapTrendFromDb);

export const sbGetMovements = (schoolId) => sbGetBySchool('personnel_movements', schoolId, mapMovementFromDb, 'id', false);
export const sbSaveMovement = (schoolId, data) => sbSaveScoped('personnel_movements', data.id, mapMovementToDb(data, schoolId), mapMovementFromDb);

export const sbGetLearners = (schoolId) => sbGetBySchool('learners', schoolId, mapLearnerFromDb, 'full_name', true);
export const sbSaveLearner = (schoolId, data) => sbSaveScoped('learners', data.id, mapLearnerToDb(data, schoolId), mapLearnerFromDb);

export const sbGetInventory = (schoolId) => sbGetBySchool('inventory_items', schoolId, mapInventoryFromDb, 'id', true);
export const sbSaveInventory = (schoolId, data) => sbSaveScoped('inventory_items', data.id, mapInventoryToDb(data, schoolId), mapInventoryFromDb);

export const sbGetMooe = (schoolId) => sbGetBySchool('mooe_disbursals', schoolId, mapMooeFromDb, 'id', false);
export const sbSaveMooe = (schoolId, data) => sbSaveScoped('mooe_disbursals', data.id, mapMooeToDb(data, schoolId), mapMooeFromDb);

export const sbGetHealth = (schoolId) => sbGetBySchool('health_records', schoolId, mapHealthFromDb, 'id', false);
export const sbSaveHealth = (schoolId, data) => sbSaveScoped('health_records', data.id, mapHealthToDb(data, schoolId), mapHealthFromDb);

export const sbGetFiles = async (schoolId) => {
  const rows = await sbGetBySchool('school_files', schoolId, mapFileFromDb, 'id', false);
  return rows.filter((f) => !String(f.category || '').startsWith('__SYS_'));
};
export const sbGetAllFiles = (category = 'Photo Documentation') =>
  requireReadyTable(async () => {
    let q = supabase.from('school_files').select('*').order('activity_date', { ascending: false }).order('id', { ascending: false });
    if (category && category !== 'ALL') q = q.eq('category', category);
    const data = assertSbOk(await q, 'Load gallery files');
    return (data || [])
      .map(mapFileFromDb)
      .filter((f) => !String(f.category || '').startsWith('__SYS_'));
  });
export const sbSaveFile = (schoolId, data) => sbSaveScoped('school_files', data.id, mapFileToDb(data, schoolId), mapFileFromDb);

// ==========================================
// SERVICE RECORDS (CSC FORM 211)
// ==========================================
export async function sbGetServiceRecords(schoolId) {
  return requireReadyTable(async () => {
    const [hRes, eRes] = await Promise.all([
      supabase.from('service_records').select('*').eq('school_id', String(schoolId)).order('employee_name'),
      supabase.from('service_record_entries').select('*').eq('school_id', String(schoolId)).order('sort_order').order('id')
    ]);
    const headers = assertSbOk(hRes, 'Load service_records') || [];
    const entries = assertSbOk(eRes, 'Load service_record_entries') || [];
    const byRec = new Map();
    for (const e of entries) {
      const arr = byRec.get(e.service_record_id) || [];
      arr.push(e);
      byRec.set(e.service_record_id, arr);
    }
    return headers.map((h) => mapServiceRecordFromDb(h, byRec.get(h.id) || []));
  });
}

export async function sbSaveServiceRecord(schoolId, data) {
  return requireReadyTable(async () => {
    const headerRow = mapServiceRecordToDb(data, schoolId);
    if (data.id) {
      const savedHeader = assertSbOk(
        await supabase.from('service_records').update(headerRow).eq('id', data.id).select().single(),
        'Update service_records'
      );
      const entries = assertSbOk(
        await supabase.from('service_record_entries').select('*').eq('service_record_id', data.id).order('sort_order').order('id'),
        'Reload entries'
      );
      return mapServiceRecordFromDb(savedHeader, entries || []);
    }

    const savedHeader = assertSbOk(
      await supabase.from('service_records').insert(headerRow).select().single(),
      'Insert service_records'
    );
    const initialEntries = (data.entries || []).map((e, idx) =>
      mapServiceEntryToDb({ ...e, sortOrder: e.sortOrder || idx + 1 }, savedHeader.id, schoolId)
    );
    let savedEntries = [];
    if (initialEntries.length > 0) {
      savedEntries = assertSbOk(
        await supabase.from('service_record_entries').insert(initialEntries).select(),
        'Insert initial service entries'
      );
    }
    return mapServiceRecordFromDb(savedHeader, savedEntries);
  });
}

export async function sbSaveServiceEntry(serviceRecordId, schoolId, entryData) {
  return requireReadyTable(async () => {
    const row = mapServiceEntryToDb(entryData, serviceRecordId, schoolId);
    if (entryData.id) {
      const saved = assertSbOk(
        await supabase.from('service_record_entries').update(row).eq('id', entryData.id).select().single(),
        'Update service entry'
      );
      await supabase.from('service_records').update({ updated_at: new Date().toISOString() }).eq('id', serviceRecordId);
      return mapServiceEntryFromDb(saved);
    }
    if (!entryData.sortOrder) {
      const maxRes = await supabase
        .from('service_record_entries')
        .select('sort_order')
        .eq('service_record_id', serviceRecordId)
        .order('sort_order', { ascending: false })
        .limit(1);
      row.sort_order = (maxRes.data?.[0]?.sort_order || 0) + 1;
    }
    const saved = assertSbOk(
      await supabase.from('service_record_entries').insert(row).select().single(),
      'Insert service entry'
    );
    await supabase.from('service_records').update({ updated_at: new Date().toISOString() }).eq('id', serviceRecordId);
    return mapServiceEntryFromDb(saved);
  });
}

// ==========================================
// DEPED LEAVE LEDGER & CS FORM NO. 6
// (Uses native leave_balances/leave_applications tables, with transparent school_files cloud bridge fallback if SQL tables are not yet created)
// ==========================================
export const LEAVE_SQL_MIGRATION = `-- Run inside Supabase SQL Editor (Dashboard -> SQL -> New Query)
CREATE TABLE IF NOT EXISTS public.leave_balances (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  school_id TEXT NOT NULL,
  personnel_id BIGINT,
  employee_key TEXT NOT NULL DEFAULT '',
  employee_name TEXT NOT NULL DEFAULT '',
  position TEXT DEFAULT '',
  personnel_group TEXT DEFAULT 'Non-Teaching',
  monthly_salary NUMERIC DEFAULT 0,
  vl_earned NUMERIC DEFAULT 15,
  sl_earned NUMERIC DEFAULT 15,
  service_credits NUMERIC DEFAULT 0,
  wellness_quota NUMERIC DEFAULT 5,
  spl_quota NUMERIC DEFAULT 3,
  forced_leave_quota NUMERIC DEFAULT 5,
  calamity_quota NUMERIC DEFAULT 5,
  as_of_date TEXT DEFAULT '',
  last_accrual_month TEXT DEFAULT '',
  remarks TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.leave_applications (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  school_id TEXT NOT NULL,
  personnel_id BIGINT,
  employee_key TEXT NOT NULL DEFAULT '',
  office_department TEXT DEFAULT '',
  last_name TEXT DEFAULT '',
  first_name TEXT DEFAULT '',
  middle_name TEXT DEFAULT '',
  date_of_filing TEXT DEFAULT '',
  position TEXT DEFAULT '',
  salary NUMERIC DEFAULT 0,
  personnel_group TEXT DEFAULT 'Non-Teaching',
  leave_type TEXT NOT NULL DEFAULT 'Vacation Leave',
  leave_details_type TEXT DEFAULT 'Within the Philippines',
  leave_details_specify TEXT DEFAULT '',
  working_days_applied NUMERIC DEFAULT 1,
  inclusive_dates TEXT DEFAULT '',
  commutation TEXT DEFAULT 'Not Requested',
  cert_as_of_date TEXT DEFAULT '',
  vl_total_earned NUMERIC DEFAULT 0,
  vl_less_this_app NUMERIC DEFAULT 0,
  vl_balance NUMERIC DEFAULT 0,
  sl_total_earned NUMERIC DEFAULT 0,
  sl_less_this_app NUMERIC DEFAULT 0,
  sl_balance NUMERIC DEFAULT 0,
  recommendation TEXT DEFAULT 'For approval',
  disapproval_reason TEXT DEFAULT '',
  approved_days_with_pay NUMERIC DEFAULT 0,
  approved_days_without_pay NUMERIC DEFAULT 0,
  approved_others_specify TEXT DEFAULT '',
  status TEXT DEFAULT 'Pending',
  certifying_officer_name TEXT DEFAULT '',
  certifying_officer_title TEXT DEFAULT 'Administrative Officer II',
  recommending_officer_name TEXT DEFAULT '',
  recommending_officer_title TEXT DEFAULT 'Principal III',
  approving_officer_name TEXT DEFAULT '',
  approving_officer_title TEXT DEFAULT 'Assistant Schools Division Superintendent',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT ALL ON TABLE public.leave_balances, public.leave_applications TO anon, authenticated;
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "deped_cms_public_access" ON public.leave_balances FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "deped_cms_public_access" ON public.leave_applications FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
NOTIFY pgrst, 'reload schema';`;

let _leaveBridgeActive = false;
export const isLeaveUsingCloudBridge = () => _leaveBridgeActive;

const BRIDGE_BAL_CATEGORY = '__SYS_LEAVE_BAL__';
const BRIDGE_APP_CATEGORY = '__SYS_LEAVE_APP__';

async function readBridgeLeaveRecords(schoolId, bridgeCategory) {
  const { data, error } = await supabase
    .from('school_files')
    .select('*')
    .eq('school_id', String(schoolId))
    .eq('category', bridgeCategory)
    .order('id', { ascending: false });
  if (error) throw error;
  return (data || [])
    .map((row) => {
      try {
        const parsed = JSON.parse(row.description || '{}');
        return { ...parsed, id: row.id, schoolId: row.school_id };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function seedBridgeIfEmpty(schoolId, bridgeCategory, seedRows, keyFn) {
  if (String(schoolId) !== '502792' || !seedRows?.length) return [];
  const existing = await readBridgeLeaveRecords(schoolId, bridgeCategory);
  if (existing.length > 0) return existing;
  const payload = seedRows.map((item) => ({
    school_id: '502792',
    category: bridgeCategory,
    title: keyFn(item),
    description: JSON.stringify(item),
    school_year: 'SY 2026-2027',
    activity_date: item.dateOfFiling || item.asOfDate || '2026-12-10',
    file_type: 'json',
    file_name: 'leave_record.json'
  }));
  const { data, error } = await supabase.from('school_files').insert(payload).select('*');
  if (error) return [];
  return (data || []).map((row) => ({ ...JSON.parse(row.description || '{}'), id: row.id, schoolId: row.school_id }));
}

export async function sbGetLeaveBalances(schoolId) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const res = await supabase.from('leave_balances').select('*').eq('school_id', String(schoolId)).order('employee_name');
  if (!res.error) {
    _leaveBridgeActive = false;
    if ((res.data || []).length === 0 && String(schoolId) === '502792') {
      const seedPayload = seededLeaveBalances.map((b) => mapLeaveBalanceToDb(b, '502792'));
      const inserted = await supabase.from('leave_balances').insert(seedPayload).select('*');
      if (!inserted.error && inserted.data) return inserted.data.map(mapLeaveBalanceFromDb);
    }
    return (res.data || []).map(mapLeaveBalanceFromDb);
  }
  if (isSchemaMissingError(res.error)) {
    _leaveBridgeActive = true;
    const rows = await readBridgeLeaveRecords(schoolId, BRIDGE_BAL_CATEGORY);
    if (rows.length === 0 && String(schoolId) === '502792') {
      return seedBridgeIfEmpty(schoolId, BRIDGE_BAL_CATEGORY, seededLeaveBalances, (b) => b.employeeName);
    }
    return rows.sort((a, b) => String(a.employeeName || '').localeCompare(String(b.employeeName || '')));
  }
  assertSbOk(res, 'Load leave_balances');
  return [];
}

export async function sbSaveLeaveBalance(schoolId, data) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const empKey = String(data.employeeKey || data.employeeName || '').trim().toUpperCase();
  if (!empKey) throw new Error('Employee Name / Key is required.');
  const normalizedObj = { ...data, schoolId: String(schoolId), employeeKey: empKey, employeeName: data.employeeName || empKey, updatedAt: new Date().toISOString() };
  const row = mapLeaveBalanceToDb(normalizedObj, schoolId);

  const probe = data.id
    ? await supabase.from('leave_balances').update(row).eq('id', data.id).select().single()
    : await supabase.from('leave_balances').select('id').eq('school_id', String(schoolId)).eq('employee_key', empKey).maybeSingle();

  if (!probe.error) {
    _leaveBridgeActive = false;
    if (data.id) return mapLeaveBalanceFromDb(probe.data);
    if (probe.data?.id) {
      const updated = assertSbOk(
        await supabase.from('leave_balances').update(row).eq('id', probe.data.id).select().single(),
        'Update leave_balances'
      );
      return mapLeaveBalanceFromDb(updated);
    }
    const inserted = assertSbOk(
      await supabase.from('leave_balances').insert(row).select().single(),
      'Insert leave_balances'
    );
    return mapLeaveBalanceFromDb(inserted);
  }

  if (isSchemaMissingError(probe.error)) {
    _leaveBridgeActive = true;
    const all = await readBridgeLeaveRecords(schoolId, BRIDGE_BAL_CATEGORY);
    const existing = data.id
      ? all.find((x) => x.id === data.id)
      : all.find((x) => String(x.employeeKey || '').toUpperCase() === empKey);
    const filePayload = {
      school_id: String(schoolId),
      category: BRIDGE_BAL_CATEGORY,
      title: normalizedObj.employeeName,
      description: JSON.stringify(normalizedObj),
      school_year: 'SY 2026-2027',
      activity_date: normalizedObj.asOfDate || new Date().toISOString().substring(0, 10),
      file_type: 'json',
      file_name: 'leave_balance.json'
    };
    if (existing?.id) {
      const upd = assertSbOk(
        await supabase.from('school_files').update(filePayload).eq('id', existing.id).select().single(),
        'Update bridged leave balance'
      );
      return { ...normalizedObj, id: upd.id, schoolId: upd.school_id };
    }
    const ins = assertSbOk(
      await supabase.from('school_files').insert(filePayload).select().single(),
      'Insert bridged leave balance'
    );
    return { ...normalizedObj, id: ins.id, schoolId: ins.school_id };
  }

  assertSbOk(probe, 'Save leave balance');
  return null;
}

export async function sbDeleteLeaveBalance(id) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const res = await supabase.from('leave_balances').delete().eq('id', id);
  if (!res.error) return;
  if (isSchemaMissingError(res.error)) {
    assertSbOk(await supabase.from('school_files').delete().eq('id', id).eq('category', BRIDGE_BAL_CATEGORY), 'Delete bridged leave balance');
    return;
  }
  assertSbOk(res, 'Delete leave balance');
}

export async function sbAccrueMonthlyLeaveCredits(schoolId, targetMonth) {
  const balances = await sbGetLeaveBalances(schoolId);
  let accruedCount = 0;
  const today = new Date().toISOString().substring(0, 10);
  const updatedList = [];
  for (const b of balances) {
    if (b.personnelGroup === 'Non-Teaching' && b.lastAccrualMonth !== targetMonth) {
      const saved = await sbSaveLeaveBalance(schoolId, {
        ...b,
        vlEarned: Number((Number(b.vlEarned || 0) + 1.25).toFixed(3)),
        slEarned: Number((Number(b.slEarned || 0) + 1.25).toFixed(3)),
        lastAccrualMonth: targetMonth,
        asOfDate: today
      });
      updatedList.push(saved);
      accruedCount += 1;
    } else {
      updatedList.push(b);
    }
  }
  return { accruedCount, targetMonth, balances: updatedList };
}

export async function sbGetLeaveApplications(schoolId) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const res = await supabase
    .from('leave_applications')
    .select('*')
    .eq('school_id', String(schoolId))
    .order('date_of_filing', { ascending: false })
    .order('id', { ascending: false });
  if (!res.error) {
    _leaveBridgeActive = false;
    if ((res.data || []).length === 0 && String(schoolId) === '502792') {
      const seedPayload = seededLeaveApplications.map((a) => mapLeaveAppToDb(a, '502792'));
      const inserted = await supabase.from('leave_applications').insert(seedPayload).select('*');
      if (!inserted.error && inserted.data) return inserted.data.map(mapLeaveAppFromDb);
    }
    return (res.data || []).map(mapLeaveAppFromDb);
  }
  if (isSchemaMissingError(res.error)) {
    _leaveBridgeActive = true;
    const rows = await readBridgeLeaveRecords(schoolId, BRIDGE_APP_CATEGORY);
    if (rows.length === 0 && String(schoolId) === '502792') {
      return seedBridgeIfEmpty(schoolId, BRIDGE_APP_CATEGORY, seededLeaveApplications, (a) => `${a.lastName}, ${a.firstName} - ${a.leaveType}`);
    }
    return rows.sort((a, b) => String(b.dateOfFiling || '').localeCompare(String(a.dateOfFiling || '')) || Number(b.id) - Number(a.id));
  }
  assertSbOk(res, 'Load leave_applications');
  return [];
}

export async function sbSaveLeaveApplication(schoolId, data) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const empKey = String(
    data.employeeKey ||
      `${String(data.lastName || '').trim()}, ${String(data.firstName || '').trim()}${data.middleName ? ' ' + String(data.middleName).trim() : ''}`
  )
    .trim()
    .toUpperCase();
  const normalizedObj = { ...data, schoolId: String(schoolId), employeeKey: empKey, updatedAt: new Date().toISOString() };
  const row = mapLeaveAppToDb(normalizedObj, schoolId);

  const res = data.id
    ? await supabase.from('leave_applications').update(row).eq('id', data.id).select().single()
    : await supabase.from('leave_applications').insert(row).select().single();

  if (!res.error) {
    _leaveBridgeActive = false;
    return mapLeaveAppFromDb(res.data);
  }

  if (isSchemaMissingError(res.error)) {
    _leaveBridgeActive = true;
    const filePayload = {
      school_id: String(schoolId),
      category: BRIDGE_APP_CATEGORY,
      title: `${normalizedObj.employeeKey} | ${normalizedObj.leaveType}`,
      description: JSON.stringify(normalizedObj),
      school_year: 'SY 2026-2027',
      activity_date: normalizedObj.dateOfFiling || new Date().toISOString().substring(0, 10),
      file_type: 'json',
      file_name: 'leave_application.json'
    };
    if (data.id) {
      const upd = assertSbOk(
        await supabase.from('school_files').update(filePayload).eq('id', data.id).select().single(),
        'Update bridged leave application'
      );
      return { ...normalizedObj, id: upd.id, schoolId: upd.school_id };
    }
    const ins = assertSbOk(
      await supabase.from('school_files').insert(filePayload).select().single(),
      'Insert bridged leave application'
    );
    return { ...normalizedObj, id: ins.id, schoolId: ins.school_id };
  }

  assertSbOk(res, 'Save leave application');
  return null;
}

export async function sbDeleteLeaveApplication(id) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const res = await supabase.from('leave_applications').delete().eq('id', id);
  if (!res.error) return;
  if (isSchemaMissingError(res.error)) {
    assertSbOk(await supabase.from('school_files').delete().eq('id', id).eq('category', BRIDGE_APP_CATEGORY), 'Delete bridged leave application');
    return;
  }
  assertSbOk(res, 'Delete leave application');
}

// ==========================================
// EARLY-WARNING DISTRICT PROGRAMS, EVENTS & ADVISORIES
// ==========================================
const BRIDGE_EVENT_CATEGORY = '__SYS_DISTRICT_EVENT__';

const safeParseJsonArray = (raw, fallback = []) => {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const mapDistrictEventFromDb = (r) => ({
  id: r.id,
  schoolId: r.school_id || 'DISTRICT',
  scopeLabel: r.scope_label || 'UMINGAN DISTRICT II',
  category: r.category || 'Urgent Advisory / Memo',
  priority: r.priority || 'Urgent',
  targetAudiences: safeParseJsonArray(r.target_audiences_json, ['School Heads', 'Teaching Staff', 'Non-Teaching Staff']),
  title: r.title || '',
  description: r.description || '',
  eventDate: r.event_date || '',
  eventTime: r.event_time || '',
  deadlineDate: r.deadline_date || '',
  venueOrLink: r.venue_or_link || '',
  memoRefNumber: r.memo_ref_number || '',
  requiredAction: r.required_action || '',
  attachmentUrl: r.attachment_url || '',
  postedBy: r.posted_by || '',
  postedRole: r.posted_role || '',
  isPinned: Boolean(r.is_pinned),
  acknowledgements: safeParseJsonArray(r.acknowledgements_json, []),
  createdAt: r.created_at || new Date().toISOString(),
  updatedAt: r.updated_at || new Date().toISOString()
});

const mapDistrictEventToDb = (ev) => ({
  school_id: String(ev.schoolId || 'DISTRICT'),
  scope_label: ev.scopeLabel || 'UMINGAN DISTRICT II',
  category: ev.category || 'Urgent Advisory / Memo',
  priority: ev.priority || 'Urgent',
  target_audiences_json: JSON.stringify(ev.targetAudiences || ['School Heads', 'Teaching Staff', 'Non-Teaching Staff']),
  title: ev.title || '',
  description: ev.description || '',
  event_date: ev.eventDate || '',
  event_time: ev.eventTime || '',
  deadline_date: ev.deadlineDate || '',
  venue_or_link: ev.venueOrLink || '',
  memo_ref_number: ev.memoRefNumber || '',
  required_action: ev.requiredAction || '',
  attachment_url: ev.attachmentUrl || '',
  posted_by: ev.postedBy || '',
  posted_role: ev.postedRole || '',
  is_pinned: Boolean(ev.isPinned),
  acknowledgements_json: JSON.stringify(ev.acknowledgements || []),
  updated_at: new Date().toISOString()
});

async function readBridgeDistrictEvents() {
  const { data, error } = await supabase
    .from('school_files')
    .select('*')
    .eq('category', BRIDGE_EVENT_CATEGORY)
    .order('id', { ascending: false });
  if (error) throw error;
  return (data || [])
    .map((row) => {
      try {
        const parsed = JSON.parse(row.description || '{}');
        return { ...parsed, id: row.id };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export async function sbGetDistrictEvents() {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const res = await supabase
    .from('district_events')
    .select('*')
    .order('is_pinned', { ascending: false })
    .order('event_date', { ascending: true })
    .order('created_at', { ascending: false });

  if (!res.error) {
    if ((res.data || []).length === 0) {
      const inserted = await supabase.from('district_events').insert(seededDistrictEvents.map(mapDistrictEventToDb)).select('*');
      if (!inserted.error && inserted.data) return inserted.data.map(mapDistrictEventFromDb);
    }
    return (res.data || []).map(mapDistrictEventFromDb);
  }

  if (isSchemaMissingError(res.error)) {
    const existing = await readBridgeDistrictEvents();
    if (existing.length === 0) {
      const bridgePayload = seededDistrictEvents.map((ev) => ({
        school_id: String(ev.schoolId || '502792'),
        category: BRIDGE_EVENT_CATEGORY,
        title: ev.title,
        description: JSON.stringify(ev),
        school_year: 'SY 2026-2027',
        activity_date: ev.eventDate || new Date().toISOString().substring(0, 10),
        file_type: 'json',
        file_name: 'district_event.json'
      }));
      const ins = await supabase.from('school_files').insert(bridgePayload).select('*');
      if (!ins.error && ins.data) {
        return ins.data.map((row) => ({ ...JSON.parse(row.description || '{}'), id: row.id }));
      }
    }
    return existing;
  }

  assertSbOk(res, 'Load district_events');
  return [];
}

export async function sbSaveDistrictEvent(data) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const cleanObj = {
    ...data,
    schoolId: String(data.schoolId || 'DISTRICT'),
    targetAudiences: Array.isArray(data.targetAudiences) ? data.targetAudiences : ['School Heads', 'Teaching Staff', 'Non-Teaching Staff'],
    acknowledgements: Array.isArray(data.acknowledgements) ? data.acknowledgements : [],
    updatedAt: new Date().toISOString()
  };
  const row = mapDistrictEventToDb(cleanObj);

  const res = data.id
    ? await supabase.from('district_events').update(row).eq('id', data.id).select().single()
    : await supabase.from('district_events').insert(row).select().single();

  if (!res.error) return mapDistrictEventFromDb(res.data);

  if (isSchemaMissingError(res.error)) {
    const filePayload = {
      school_id: cleanObj.schoolId === 'DISTRICT' ? '502792' : cleanObj.schoolId,
      category: BRIDGE_EVENT_CATEGORY,
      title: cleanObj.title,
      description: JSON.stringify(cleanObj),
      school_year: 'SY 2026-2027',
      activity_date: cleanObj.eventDate || new Date().toISOString().substring(0, 10),
      file_type: 'json',
      file_name: 'district_event.json'
    };
    if (data.id) {
      const upd = assertSbOk(
        await supabase.from('school_files').update(filePayload).eq('id', data.id).select().single(),
        'Update bridged district event'
      );
      return { ...cleanObj, id: upd.id };
    }
    const ins = assertSbOk(
      await supabase.from('school_files').insert(filePayload).select().single(),
      'Insert bridged district event'
    );
    return { ...cleanObj, id: ins.id };
  }

  assertSbOk(res, 'Save district event');
  return null;
}

export async function sbAcknowledgeDistrictEvent(id, ackEntry) {
  const all = await sbGetDistrictEvents();
  const target = all.find((x) => x.id === id);
  if (!target) throw new Error('Program/Event dispatch not found.');
  const acks = Array.isArray(target.acknowledgements) ? [...target.acknowledgements] : [];
  const exists = acks.some(
    (a) =>
      String(a.schoolId || '').toUpperCase() === String(ackEntry.schoolId || '').toUpperCase() &&
      String(a.name || '').toUpperCase() === String(ackEntry.name || '').toUpperCase()
  );
  if (!exists) {
    acks.push({
      schoolId: ackEntry.schoolId || 'DISTRICT',
      name: ackEntry.name || 'Staff Member',
      role: ackEntry.role || 'Personnel',
      acknowledgedAt: new Date().toISOString()
    });
  }
  return sbSaveDistrictEvent({ ...target, acknowledgements: acks });
}

export async function sbDeleteDistrictEvent(id) {
  if (!isSupabaseConfigured || !supabase) throw new SupabaseFallbackError('Supabase not configured');
  const res = await supabase.from('district_events').delete().eq('id', id);
  if (!res.error) return;
  if (isSchemaMissingError(res.error)) {
    assertSbOk(await supabase.from('school_files').delete().eq('id', id).eq('category', BRIDGE_EVENT_CATEGORY), 'Delete bridged district event');
    return;
  }
  assertSbOk(res, 'Delete district event');
}
