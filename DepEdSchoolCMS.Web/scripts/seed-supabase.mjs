import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { seededLeaveBalances, seededLeaveApplications } from '../src/services/seededLeaveData.js';
import { seededDistrictEvents } from '../src/services/seededEventsData.js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://ukhmrgbkrfawgszltzsr.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_uB7grQdiSm_z6PzMvXITdA_Kdih_GuP';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const seededPath = path.resolve(process.cwd(), 'src/services/seededData.json');
const seeded = JSON.parse(fs.readFileSync(seededPath, 'utf8'));

const defaultUsers = [
  { email: 'admin@deped.gov.ph', password: 'admin123', role: 'Superintendent', schoolId: '', name: 'Dr. Ruby Almonte Balignasay, PSDS' },
  { email: 'principal.donmontano@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '502792', name: 'Dr. Armando Villa De Guzman' },
  { email: 'armando.deguzman100@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '502792', name: 'Dr. Armando Villa De Guzman' },
  { email: 'principal.sanvicente@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '300401', name: 'Sir Frederick Bello' },
  { email: 'principal.starosa@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '101236', name: 'Mam Len P. Benter TIC' }
];

const resolvePersonnelEmail = (p, fallbackSid) => {
  const sid = String(p.schoolId || fallbackSid || '');
  const raw = String(p.emailAddress || '').trim().toLowerCase();
  if (raw) return raw;
  const slugSource = p.employeeNumber || p.fullName || `staff${p.id || ''}`;
  const slug = String(slugSource).replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || `staff${p.id || ''}`;
  return `${slug}.${sid}@deped.gov.ph`;
};

async function run() {
  console.log('Checking Supabase schema on:', SUPABASE_URL);
  const probe = await supabase.from('school_personnel').select('id', { count: 'exact' }).limit(1);
  if (probe.error) {
    console.error('\n[!] Schema not initialized yet:', probe.error.message || `HTTP ${probe.status}`);
    console.error('Please open https://supabase.com/dashboard/project/ukhmrgbkrfawgszltzsr/sql/new');
    console.error('Paste and Run C:\\Users\\me\\Desktop\\RONNEL\\DepEdSchoolCMS.Complete\\supabase_setup.sql first, then re-run this script.');
    process.exit(1);
  }

  // 1. district_schools
  const existingSchoolsRes = await supabase.from('district_schools').select('school_id');
  if (existingSchoolsRes.error) throw existingSchoolsRes.error;
  const existingSchoolIds = new Set((existingSchoolsRes.data || []).map((s) => String(s.school_id)));
  const newSchools = (seeded.schools || [])
    .filter((s) => !existingSchoolIds.has(String(s.schoolId)))
    .map((s) => ({
      school_id: String(s.schoolId),
      name: s.name,
      level: s.level || 'Elementary',
      zone: s.zone || 'Umingan District II',
      principal: s.principal || '',
      contact: s.contact || '',
      logo_url: s.logoUrl || '',
      cover_url: s.coverUrl || '',
      motto: s.motto || '',
      bio: s.bio || '',
      fb_page_url: s.fbPageUrl || '',
      twitter_url: s.twitterUrl || '',
      youtube_url: s.youtubeUrl || '',
      status: s.status || 'Operational',
      address: s.address || '',
      grade_levels: s.gradeLevels || '',
      total_enrollment: s.totalEnrollment || 0,
      teaching_count: s.teachingCount || 0,
      non_teaching_count: s.nonTeachingCount || 0,
      classrooms_count: s.classroomsCount || 0,
      facilities: s.facilities || '',
      programs: s.programs || '',
      classification: s.classification || 'Public School',
      special_curricular: s.specialCurricular || ''
    }));
  if (newSchools.length > 0) {
    const r = await supabase.from('district_schools').insert(newSchools);
    if (r.error) throw r.error;
    console.log('Inserted missing schools:', newSchools.length);
  } else {
    console.log('Schools already present.');
  }

  // 2. school_personnel
  const personnelIdMap = new Map();
  const { count: pCount } = await supabase.from('school_personnel').select('id', { count: 'exact' }).limit(1);
  if ((pCount ?? 0) === 0) {
    const payload = (seeded.personnel || []).map((p) => ({
      school_id: String(p.schoolId),
      employee_number: p.employeeNumber || '',
      item_number: p.itemNumber || '',
      full_name: p.fullName || '',
      last_name: p.lastName || '',
      first_name: p.firstName || '',
      middle_name: p.middleName || '',
      position: p.position || 'Teacher I',
      salary_grade: p.salaryGrade || 11,
      step: p.step || 1,
      authorized_salary: p.authorizedSalary || p.monthlySalary || 0,
      actual_salary: p.actualSalary || p.monthlySalary || 0,
      monthly_salary: p.monthlySalary || p.actualSalary || 0,
      date_of_original_appointment: p.dateOfOriginalAppointment || '',
      date_of_latest_appointment: p.dateOfLatestAppointment || '',
      employment_status: p.employmentStatus || 'Permanent',
      civil_service_eligibility: p.civilServiceEligibility || 'LET',
      years_in_service: p.yearsInService || '',
      sex: p.sex || 'F',
      date_of_birth: p.dateOfBirth || '',
      age: p.age || 0,
      tin: p.tin || '',
      gsis_bp_number: p.gsisBpNumber || '',
      pag_ibig_number: p.pagIbigNumber || '',
      phil_health_number: p.philHealthNumber || '',
      permanent_address: p.permanentAddress || '',
      contact_number: p.contactNumber || '',
      email_address: resolvePersonnelEmail(p, p.schoolId),
      facebook_name: p.facebookName || '',
      personnel_type: p.personnelType || 'Teaching',
      department: p.department || 'Elementary',
      grade_assignment: p.gradeAssignment || '',
      section_assignment: p.sectionAssignment || ''
    }));
    const ins = await supabase.from('school_personnel').insert(payload).select('id');
    if (ins.error) throw ins.error;
    (seeded.personnel || []).forEach((orig, idx) => {
      if (ins.data[idx]) personnelIdMap.set(orig.id, ins.data[idx].id);
    });
    console.log('Seeded school_personnel:', ins.data.length);
  } else {
    console.log('school_personnel already has rows:', pCount);
    const existingP = await supabase.from('school_personnel').select('id, school_id, full_name, employee_number');
    if (existingP.error) throw existingP.error;
    for (const orig of seeded.personnel || []) {
      const match = (existingP.data || []).find(
        (x) =>
          String(x.school_id) === String(orig.schoolId) &&
          ((orig.employeeNumber && String(x.employee_number) === String(orig.employeeNumber)) ||
            String(x.full_name || '').toLowerCase() === String(orig.fullName || '').toLowerCase())
      );
      if (match) personnelIdMap.set(orig.id, match.id);
    }
  }

  // 3. users
  const existingUsersRes = await supabase.from('users').select('email');
  if (!existingUsersRes.error) {
    const existingEmails = new Set((existingUsersRes.data || []).map((u) => String(u.email || '').toLowerCase()));
    const allUsers = [
      ...defaultUsers,
      ...(seeded.personnel || []).map((p) => ({
        email: resolvePersonnelEmail(p, p.schoolId),
        password: `deped${p.schoolId}`,
        role: 'School Personnel',
        schoolId: String(p.schoolId),
        name: p.fullName
      }))
    ];
    const toInsert = [];
    for (const u of allUsers) {
      const em = String(u.email || '').toLowerCase();
      if (!em || existingEmails.has(em)) continue;
      existingEmails.add(em);
      toInsert.push({
        username: em,
        email: em,
        password: u.password,
        password_hash: u.password,
        role: u.role,
        school_id: u.schoolId || '',
        name: u.name,
        full_name: u.name,
        is_verified: true,
        is_active: true
      });
    }
    if (toInsert.length > 0) {
      const r = await supabase.from('users').insert(toInsert);
      if (r.error) throw r.error;
      console.log('Seeded users:', toInsert.length);
    }
  }

  // 4. service_records + entries
  const { count: srCount } = await supabase.from('service_records').select('id', { count: 'exact' }).limit(1);
  if ((srCount ?? 0) === 0) {
    const srHeaders = (seeded.serviceRecords || []).map((r) => ({
      school_id: String(r.schoolId),
      personnel_id: r.personnelId ? personnelIdMap.get(r.personnelId) || r.personnelId : null,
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
      noted_by_title: r.notedByTitle || ''
    }));
    const insH = await supabase.from('service_records').insert(srHeaders).select('id');
    if (insH.error) throw insH.error;
    const allEntries = [];
    (seeded.serviceRecords || []).forEach((orig, idx) => {
      const newRec = insH.data[idx];
      if (!newRec) return;
      (orig.entries || []).forEach((e, eIdx) => {
        allEntries.push({
          service_record_id: newRec.id,
          school_id: String(orig.schoolId),
          sort_order: e.sortOrder || eIdx + 1,
          date_from: e.dateFrom || '',
          date_to: e.dateTo || '',
          designation: e.designation || '',
          status: e.status || '',
          salary: String(e.salary ?? ''),
          office_entity_div: e.officeEntityDiv || '',
          leave_abs_wop: e.leaveAbsWop || 'None',
          separation_date: e.separationDate || 'None',
          separation_cause: e.separationCause || 'None',
          remarks: e.remarks || ''
        });
      });
    });
    for (let i = 0; i < allEntries.length; i += 100) {
      const r = await supabase.from('service_record_entries').insert(allEntries.slice(i, i + 100));
      if (r.error) throw r.error;
    }
    console.log('Seeded service_records:', insH.data.length, 'entries:', allEntries.length);
  } else {
    console.log('service_records already has rows:', srCount);
  }

  // 5. Remaining modules
  const seedTable = async (table, rows, mapFn) => {
    const { count } = await supabase.from(table).select('id', { count: 'exact' }).limit(1);
    if ((count ?? 0) > 0 || !rows?.length) {
      console.log(`${table} skipped (existing count=${count ?? 0})`);
      return;
    }
    const r = await supabase.from(table).insert(rows.map(mapFn));
    if (r.error) throw r.error;
    console.log(`Seeded ${table}:`, rows.length);
  };

  await seedTable('class_sections', seeded.sections, (s) => ({
    school_id: String(s.schoolId), school_year: s.schoolYear || 'SY 2026-2027',
    grade_level: s.gradeLevel, section_name: s.sectionName,
    male_count: s.maleCount || 0, female_count: s.femaleCount || 0,
    total_count: s.totalCount || 0, adviser_teacher: s.adviserTeacher || ''
  }));
  await seedTable('enrollment_trends', seeded.trends, (t) => ({
    school_id: String(t.schoolId), school_year: t.schoolYear || '',
    male_count: t.maleCount || 0, female_count: t.femaleCount || 0,
    total_count: t.totalCount || 0, als_count: t.alsCount || 0, notes: t.notes || ''
  }));
  await seedTable('personnel_movements', seeded.movements, (m) => ({
    school_id: String(m.schoolId), employee_name: m.employeeName || '',
    position: m.position || '', movement_type: m.movementType || 'TRANSFERRED',
    new_station: m.newStation || '', effectivity_date: m.effectivityDate || '', remarks: m.remarks || ''
  }));
  await seedTable('learners', seeded.learners, (l) => ({
    school_id: String(l.schoolId), lrn: l.lrn || '', full_name: l.fullName || '',
    last_name: l.lastName || '', first_name: l.firstName || '', middle_name: l.middleName || '',
    sex: l.sex || 'Male', birth_date: l.birthDate || '', age: l.age || 0,
    grade_level: l.gradeLevel || 'Grade 1', section: l.section || '', adviser: l.adviser || '',
    guardian_name: l.guardianName || '', guardian_contact: l.guardianContact || '',
    address: l.address || '', is_4ps_beneficiary: Boolean(l.is4PsBeneficiary),
    nutritional_status: l.nutritionalStatus || 'Normal', enrollment_status: l.enrollmentStatus || 'Enrolled',
    school_year: l.schoolYear || 'SY 2026-2027'
  }));
  await seedTable('inventory_items', seeded.inventory, (i) => ({
    school_id: String(i.schoolId), property_number: i.propertyNumber || '',
    item_name: i.itemName || '', category: i.category || 'DCP IT Package / Computer',
    quantity: i.quantity || 1, unit: i.unit || 'Units', condition: i.condition || 'Serviceable',
    location: i.location || 'E-Classroom', source_of_fund: i.sourceOfFund || 'DepEd Central DCP',
    date_acquired: i.dateAcquired || '', estimated_value: i.estimatedValue || 0,
    custodian_person: i.custodianPerson || ''
  }));
  await seedTable('mooe_disbursals', seeded.mooe, (m) => ({
    school_id: String(m.schoolId), month_period: m.monthPeriod || '',
    activity_title: m.activityTitle || '', category: m.category || 'Utilities',
    amount_allocated: m.amountAllocated || 0, amount_disbursed: m.amountDisbursed || 0,
    disbursement_date: m.disbursementDate || '', voucher_number: m.voucherNumber || '',
    liquidation_status: m.liquidationStatus || 'Liquidated', remarks: m.remarks || ''
  }));
  await seedTable('health_records', seeded.health, (h) => ({
    school_id: String(h.schoolId), school_year: h.schoolYear || 'SY 2026-2027',
    baseline_period: h.baselinePeriod || 'Beginning of School Year (BoSY)',
    total_weighed: h.totalWeighed || 0, normal_count: h.normalCount || 0,
    wasted_count: h.wastedCount || 0, severely_wasted_count: h.severelyWastedCount || 0,
    overweight_count: h.overweightCount || 0, sbfp_beneficiaries: h.sbfpBeneficiaries || 0,
    dewormed_count: h.dewormedCount || 0, four_ps_count: h.fourPsCount || 0,
    wash_facilities_status: h.washFacilitiesStatus || '', school_nurse_or_coordinator: h.schoolNurseOrCoordinator || ''
  }));
  await seedTable('school_files', seeded.files, (f) => ({
    school_id: String(f.schoolId), category: f.category || 'Photo Documentation',
    title: f.title || '', description: f.description || '',
    school_year: f.schoolYear || 'SY 2026-2027', activity_date: f.activityDate || '',
    file_url: f.fileUrl || '', file_name: f.fileName || '', file_type: f.fileType || 'image',
    file_size: f.fileSize || '', tags: f.tags || '', reference_number: f.referenceNumber || '',
    amount: f.amount ?? null, custodian_or_uploader: f.custodianOrUploader || ''
  }));

  // Optional Leave Management tables (seed when SQL schema includes leave_balances & leave_applications)
  const lbProbe = await supabase.from('leave_balances').select('id', { count: 'exact' }).limit(1);
  if (!lbProbe.error) {
    await seedTable('leave_balances', seededLeaveBalances, (b) => ({
      school_id: String(b.schoolId), employee_key: b.employeeKey, employee_name: b.employeeName,
      position: b.position || '', personnel_group: b.personnelGroup || 'Non-Teaching',
      monthly_salary: b.monthlySalary || 0, vl_earned: b.vlEarned || 0, sl_earned: b.slEarned || 0,
      service_credits: b.serviceCredits || 0, wellness_quota: b.wellnessQuota ?? 5,
      spl_quota: b.splQuota ?? 3, forced_leave_quota: b.forcedLeaveQuota ?? 5,
      calamity_quota: b.calamityQuota ?? 5, as_of_date: b.asOfDate || '',
      last_accrual_month: b.lastAccrualMonth || '', remarks: b.remarks || ''
    }));
  } else {
    console.log('leave_balances skipped (run supabase_setup.sql to enable native table)');
  }

  const laProbe = await supabase.from('leave_applications').select('id', { count: 'exact' }).limit(1);
  if (!laProbe.error) {
    await seedTable('leave_applications', seededLeaveApplications, (a) => ({
      school_id: String(a.schoolId), employee_key: a.employeeKey, office_department: a.officeDepartment || '',
      last_name: a.lastName || '', first_name: a.firstName || '', middle_name: a.middleName || '',
      date_of_filing: a.dateOfFiling || '', position: a.position || '', salary: a.salary || 0,
      personnel_group: a.personnelGroup || 'Non-Teaching', leave_type: a.leaveType || 'Vacation Leave',
      leave_details_type: a.leaveDetailsType || 'Within the Philippines',
      leave_details_specify: a.leaveDetailsSpecify || '', working_days_applied: a.workingDaysApplied || 1,
      inclusive_dates: a.inclusiveDates || '', commutation: a.commutation || 'Not Requested',
      cert_as_of_date: a.certAsOfDate || '', vl_total_earned: a.vlTotalEarned || 0,
      vl_less_this_app: a.vlLessThisApp || 0, vl_balance: a.vlBalance || 0,
      sl_total_earned: a.slTotalEarned || 0, sl_less_this_app: a.slLessThisApp || 0,
      sl_balance: a.slBalance || 0, recommendation: a.recommendation || 'For approval',
      disapproval_reason: a.disapprovalReason || '', approved_days_with_pay: a.approvedDaysWithPay || 0,
      approved_days_without_pay: a.approvedDaysWithoutPay || 0,
      approved_others_specify: a.approvedOthersSpecify || '', status: a.status || 'Approved',
      certifying_officer_name: a.certifyingOfficerName || '', certifying_officer_title: a.certifyingOfficerTitle || '',
      recommending_officer_name: a.recommendingOfficerName || '', recommending_officer_title: a.recommendingOfficerTitle || '',
      approving_officer_name: a.approvingOfficerName || '', approving_officer_title: a.approvingOfficerTitle || ''
    }));
  } else {
    console.log('leave_applications skipped (run supabase_setup.sql to enable native table)');
  }

  const deProbe = await supabase.from('district_events').select('id', { count: 'exact' }).limit(1);
  if (!deProbe.error) {
    await seedTable('district_events', seededDistrictEvents, (ev) => ({
      school_id: String(ev.schoolId || 'DISTRICT'),
      scope_label: ev.scopeLabel || 'UMINGAN DISTRICT II',
      category: ev.category || 'Urgent Advisory / Memo',
      priority: ev.priority || 'Urgent',
      target_audiences_json: JSON.stringify(ev.targetAudiences || []),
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
      acknowledgements_json: JSON.stringify(ev.acknowledgements || [])
    }));
  } else {
    console.log('district_events skipped (run supabase_setup.sql to enable native table)');
  }

  console.log('\nDone! Supabase database is populated and ready for online use.');
}

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
