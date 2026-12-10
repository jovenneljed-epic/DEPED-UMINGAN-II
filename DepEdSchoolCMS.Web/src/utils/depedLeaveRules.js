// Official DepEd & Civil Service Commission (CSC) Omnibus Rules on Leave Engine
// Anchored on E.O. No. 292 (Rule XVI), CSC Form No. 6 (Revised 2020, Annex A),
// DepEd Order No. 53, s. 2003 (Service Credits / PVP), CSC MC No. 01, s. 2026 & DO No. 002, s. 2026 (Wellness Leave).

export const LEAVE_TYPES = [
  {
    code: 'VL',
    label: 'Vacation Leave',
    legalBasis: 'Sec. 51, Rule XVI, Omnibus Rules Implementing E.O. No. 292',
    pool: 'VL',
    advanceDays: 5,
    annualCap: null,
    eligibility: 'NON_TEACHING',
    docRequirements: [
      'File 5 working days in advance whenever possible.',
      'Indicate whether within the Philippines or Abroad (securing Travel Authority if abroad).',
      'Clearance from money/property/work accountabilities required if 30+ calendar days (CSC MC No. 2, s. 1985).'
    ],
    notes: 'Earned by Non-Teaching & Related-Teaching staff at 1.25 days/month (15 days/yr). Classroom teachers use Proportional Vacation Pay (PVP).'
  },
  {
    code: 'FL',
    label: 'Mandatory/Forced Leave',
    legalBasis: 'Sec. 25, Rule XVI, Omnibus Rules Implementing E.O. No. 292',
    pool: 'VL',
    advanceDays: 5,
    annualCap: 5,
    eligibility: 'NON_TEACHING',
    docRequirements: [
      'Annual 5-day forced leave is deducted from accumulated Vacation Leave.',
      'Forfeited if not availed within the calendar year, UNLESS cancelled/disapproved in the exigency of service by the Head of Agency.',
      'Availment of 1+ day Vacation Leave counts toward annual Forced Leave compliance.'
    ],
    notes: 'Mandatory 5 days/year from Vacation Leave. If disapproved due to Exigency of Service, 0 days are deducted.'
  },
  {
    code: 'SL',
    label: 'Sick Leave',
    legalBasis: 'Sec. 43, Rule XVI, Omnibus Rules Implementing E.O. No. 292',
    pool: 'SL',
    advanceDays: 0,
    annualCap: null,
    eligibility: 'ALL',
    docRequirements: [
      'File immediately upon employee return to duty.',
      'Medical Certificate required if exceeding 5 consecutive days or filed in advance; execute Affidavit if no medical consultation was availed.',
      'Specify In Hospital or Out Patient illness details in Sec. 6.B.'
    ],
    notes: 'Non-Teaching accrues 1.25 SL/month. Classroom teachers may offset illness absences against Vacation Service Credits (VSC) per DO 53, s. 2003.'
  },
  {
    code: 'WL',
    label: 'Wellness Leave',
    legalBasis: 'CSC MC No. 01, s. 2026 / DepEd Order No. 002, s. 2026',
    pool: 'WL',
    advanceDays: 5,
    annualCap: 5,
    maxConsecutiveDays: 3,
    eligibility: 'ALL',
    docRequirements: [
      'File via CS Form No. 6 at least 5 days prior to intended date (except emergency mental/physical wellness needs).',
      'Applies to all DepEd Teaching, Related-Teaching, and Non-Teaching personnel.',
      'For teachers during class days, school head arranges class reliever continuity.'
    ],
    notes: 'Up to 5 days per calendar year (max 3 consecutive days per availment or staggered). Non-cumulative, non-commutable, forfeited if unused at year-end.'
  },
  {
    code: 'SPL',
    label: 'Special Privilege Leave',
    legalBasis: 'Sec. 21, Rule XVI, Omnibus Rules Implementing E.O. No. 292',
    pool: 'SPL',
    advanceDays: 7,
    annualCap: 3,
    eligibility: 'NON_TEACHING',
    docRequirements: [
      'File/approve at least 1 week (7 days) prior to availment except in emergencies.',
      'Valid for personal milestones (birthday, anniversary, funeral/mourning, filial/parental obligations, relocation, graduation, calamity/enrollment).',
      'Indicate Within the Philippines or Abroad.'
    ],
    notes: 'Max 3 days per calendar year for Non-Teaching personnel; non-cumulative and non-commutable.'
  },
  {
    code: 'CALAMITY',
    label: 'Special Emergency (Calamity) Leave',
    legalBasis: 'CSC MC No. 2, s. 2012, as amended',
    pool: 'CALAMITY',
    advanceDays: 0,
    annualCap: 5,
    eligibility: 'ALL',
    docRequirements: [
      'Apply within 30 days from actual occurrence of the natural calamity/disaster (straight or staggered up to 5 working days).',
      'Validation of residence in an officially declared calamity area.',
      'Enjoyed once a year, not in every calamity instance.'
    ],
    notes: 'Up to 5 days per year without deduction from VL/SL/VSC.'
  },
  {
    code: 'VSC',
    label: 'Service Credits Offset (Teaching)',
    legalBasis: 'DepEd Order No. 53, s. 2003 / Rule XVI, EO 292',
    pool: 'VSC',
    advanceDays: 0,
    annualCap: null,
    eligibility: 'TEACHING',
    docRequirements: [
      'Earned by Teachers for authorized services during summer/Christmas breaks, weekends, or holidays (e.g., Brigada Eskwela, remedial classes, INSET, election duty).',
      'Used by Teachers to offset illness absences or authorized school-year absences.'
    ],
    notes: 'For Teaching personnel on Proportional Vacation Pay (PVP); converts/offsets 1:1 per authorized service day.'
  },
  {
    code: 'ML',
    label: 'Maternity Leave',
    legalBasis: 'R.A. No. 11210 / IRR issued by CSC, DOLE and SSS',
    pool: 'STATUTORY',
    advanceDays: 30,
    annualCap: 105,
    eligibility: 'ALL',
    docRequirements: [
      'Proof of pregnancy (ultrasound / medical certificate with expected date of delivery).',
      'Accomplished CS Form No. 6a (Notice of Allocation of Maternity Leave Credits), if allocating up to 7 days.',
      'Clearance from money/property accountabilities required (30+ calendar days).'
    ],
    notes: '105 calendar days with full pay (+15 days if Solo Parent under RA 8972).'
  },
  {
    code: 'PL',
    label: 'Paternity Leave',
    legalBasis: 'R.A. No. 8187 / CSC MC No. 71, s. 1998, as amended',
    pool: 'STATUTORY',
    advanceDays: 0,
    annualCap: 7,
    eligibility: 'ALL',
    docRequirements: [
      'Proof of child delivery (Birth Certificate or Medical Certificate) and Marriage Contract.'
    ],
    notes: '7 working days with full pay for married male employees for the first four deliveries of legitimate spouse.'
  },
  {
    code: 'SOLO',
    label: 'Solo Parent Leave',
    legalBasis: 'R.A. No. 8972 / CSC MC No. 8, s. 2004',
    pool: 'SOLO',
    advanceDays: 5,
    annualCap: 7,
    eligibility: 'ALL',
    docRequirements: [
      'File at least 5 days prior whenever possible.',
      'Updated Solo Parent Identification Card (DSWD / LGU).'
    ],
    notes: '7 working days per year; non-cumulative.'
  },
  {
    code: 'STUDY',
    label: 'Study Leave',
    legalBasis: 'Sec. 68, Rule XVI, Omnibus Rules Implementing E.O. No. 292',
    pool: 'STATUTORY',
    advanceDays: 30,
    annualCap: 180,
    eligibility: 'ALL',
    docRequirements: [
      'Meet DepEd/CSC internal scholarship or board review requirements.',
      'Signed Return-Service Contract between Agency Head and employee.',
      'Clearance required if 30+ calendar days.'
    ],
    notes: 'Up to 6 months for Master’s Thesis completion or BAR/Board Examination Review.'
  },
  {
    code: 'VAWC',
    label: '10-Day VAWC Leave',
    legalBasis: 'R.A. No. 9262 / CSC MC No. 15, s. 2005',
    pool: 'STATUTORY',
    advanceDays: 0,
    annualCap: 10,
    eligibility: 'ALL',
    docRequirements: [
      'BPO, TPO/PPO, Clerk/Prosecutor certification, OR police report + medical certificate.'
    ],
    notes: '10 days paid leave extendable when necessary per protection order.'
  },
  {
    code: 'REHAB',
    label: 'Rehabilitation Privilege',
    legalBasis: 'Sec. 55, Rule XVI, Omnibus Rules Implementing E.O. No. 292',
    pool: 'STATUTORY',
    advanceDays: 0,
    annualCap: 180,
    eligibility: 'ALL',
    docRequirements: [
      'Apply within 1 week of work-related accident.',
      'Police/incident report + medical certificate + government physician concurrence if private practitioner.'
    ],
    notes: 'Up to 6 months for wounds/injuries sustained in performance of duty.'
  },
  {
    code: 'MCW',
    label: 'Special Leave Benefits for Women',
    legalBasis: 'R.A. No. 9710 / CSC MC No. 25, s. 2010',
    pool: 'STATUTORY',
    advanceDays: 5,
    annualCap: 60,
    eligibility: 'ALL',
    docRequirements: [
      'File at least 5 days prior to scheduled gynecological surgery (or immediately upon return if emergency).',
      'Medical certificate with clinical summary, histopathological report, operative technique & recuperation estimate.'
    ],
    notes: 'Up to 2 months (60 calendar days) with full pay following gynecological surgery.'
  },
  {
    code: 'ADOPT',
    label: 'Adoption Leave',
    legalBasis: 'R.A. No. 8552',
    pool: 'STATUTORY',
    advanceDays: 15,
    annualCap: 60,
    eligibility: 'ALL',
    docRequirements: [
      'Authenticated copy of Pre-Adoptive Placement Authority issued by DSWD.'
    ],
    notes: '60 days for adoptive mother (or eligible single adopter).'
  },
  {
    code: 'OTHERS',
    label: 'Others (Specify)',
    legalBasis: 'DepEd / CSC Special Issuance (e.g., CTO, COVID Quarantine, Terminal/Monetization)',
    pool: 'NONE',
    advanceDays: 0,
    annualCap: null,
    eligibility: 'ALL',
    docRequirements: [
      'Specify exact legal/memorandum basis in the Others field (e.g., CSC MC 23 s. 2020 Covid Quarantine, CTO, Monetization).'
    ],
    notes: 'Used for DepEd-recognized special issuances or Monetization / Terminal Leave requests.'
  }
];

export const getLeaveTypeMeta = (leaveTypeName = '') => {
  const clean = String(leaveTypeName || '').trim().toLowerCase();
  if (!clean) return LEAVE_TYPES[0];
  return (
    LEAVE_TYPES.find(
      (t) =>
        t.label.toLowerCase() === clean ||
        t.code.toLowerCase() === clean ||
        clean.includes(t.label.toLowerCase()) ||
        (t.code === 'WL' && clean.includes('wellness')) ||
        (t.code === 'FL' && (clean.includes('mandatory') || clean.includes('forced'))) ||
        (t.code === 'SPL' && clean.includes('special privilege')) ||
        (t.code === 'CALAMITY' && (clean.includes('emergency') || clean.includes('calamity'))) ||
        (t.code === 'VSC' && clean.includes('service credit')) ||
        (t.code === 'MCW' && clean.includes('women'))
    ) || LEAVE_TYPES[LEAVE_TYPES.length - 1]
  );
};

// Detect Teaching (classroom PVP/VSC) vs Non-Teaching / School Head (VL/SL/SPL/FL)
export const classifyPersonnelLeaveGroup = (position = '') => {
  const pos = String(position || '').trim().toUpperCase();
  if (!pos) return 'Non-Teaching';
  if (
    /\bTEACHER\b/.test(pos) ||
    /\bMASTER TEACHER\b/.test(pos) ||
    /\bSPECIAL SCIENCE TEACHER\b/.test(pos) ||
    /\bSPED\b/.test(pos) ||
    /\bALS\b/.test(pos) ||
    /\bT-?I{1,3}\b/.test(pos) ||
    /\bMT-?I{1,4}\b/.test(pos)
  ) {
    // Teacher-In-Charge or Head Teacher acting as Teaching vs Non-Teaching: standard DepEd rule treats classroom teachers as Teaching; Principals/AO/PDO/ADAS as Non-Teaching.
    if (pos.includes('PRINCIPAL')) return 'Non-Teaching';
    return 'Teaching';
  }
  return 'Non-Teaching';
};

// Monthly salary converter: Plantilla stores annual authorized/actualSalary when >= 150000
export const resolveMonthlySalary = (person) => {
  if (!person) return '';
  const m = Number(person.monthlySalary || 0);
  if (m > 0 && m < 150000) return Math.round(m);
  const actual = Number(person.actualSalary || person.authorizedSalary || 0);
  if (actual >= 150000) return Math.round(actual / 12);
  if (actual > 0) return Math.round(actual);
  return '';
};

// Parse "LAST, FIRST MIDDLE" cleanly into { lastName, firstName, middleName }
export const splitFullName = (fullName = '') => {
  const raw = String(fullName || '').trim();
  if (!raw) return { lastName: '', firstName: '', middleName: '' };
  if (raw.includes(',')) {
    const [last, rest] = raw.split(',').map((s) => s.trim());
    const tokens = (rest || '').split(/\s+/).filter(Boolean);
    const middleName = tokens.length > 1 ? tokens.pop() : '';
    const firstName = tokens.join(' ');
    return { lastName: last, firstName, middleName };
  }
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return { lastName: parts[0], firstName: '', middleName: '' };
  if (parts.length === 2) return { lastName: parts[1], firstName: parts[0], middleName: '' };
  return {
    firstName: parts.slice(0, parts.length - 2).join(' '),
    middleName: parts[parts.length - 2],
    lastName: parts[parts.length - 1]
  };
};

// Count working days between YYYY-MM-DD dates (optionally excluding Sat/Sun)
export const countWorkingDaysBetween = (startStr, endStr, excludeWeekends = true) => {
  if (!startStr || !endStr) return 0;
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  let count = 0;
  const cur = new Date(s);
  let guard = 0;
  while (cur <= e && guard < 400) {
    const day = cur.getDay();
    if (!excludeWeekends || (day !== 0 && day !== 6)) count += 1;
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return count;
};

// Determine if a leave application deducts credits (Disapproved / Cancelled deduct 0!)
export const doesApplicationDeduct = (app) => {
  const st = String(app?.status || '').trim().toLowerCase();
  const rec = String(app?.recommendation || '').trim().toLowerCase();
  if (st === 'disapproved' || st === 'cancelled' || st === 'rejected' || st === 'withdrawn') return false;
  if (rec === 'disapproval' || rec === 'disapproved') return false;
  return true;
};

// Compute live annual & cumulative leave ledger per employee from balance + all chronological applications
export const computeEmployeeLeaveSummary = ({
  employeeKey,
  personnelGroup = 'Non-Teaching',
  balanceRecord = null,
  applications = [],
  referenceYear = new Date().getFullYear()
}) => {
  const year = Number(referenceYear) || new Date().getFullYear();
  const isTeaching = personnelGroup === 'Teaching';

  const vlBase = Number(balanceRecord?.vlEarned ?? balanceRecord?.vl_earned ?? (isTeaching ? 0 : 15));
  const slBase = Number(balanceRecord?.slEarned ?? balanceRecord?.sl_earned ?? (isTeaching ? 0 : 15));
  const vscBase = Number(balanceRecord?.serviceCredits ?? balanceRecord?.service_credits ?? (isTeaching ? 10 : 0));
  const wlQuota = Number(balanceRecord?.wellnessQuota ?? balanceRecord?.wellness_quota ?? 5);
  const splQuota = Number(balanceRecord?.splQuota ?? balanceRecord?.spl_quota ?? 3);
  const flQuota = Number(balanceRecord?.forcedLeaveQuota ?? balanceRecord?.forced_leave_quota ?? 5);
  const calamityQuota = Number(balanceRecord?.calamityQuota ?? balanceRecord?.calamity_quota ?? 5);

  let vlUsedTotal = 0;
  let slUsedTotal = 0;
  let vscUsedTotal = 0;
  let wlUsedYear = 0;
  let splUsedYear = 0;
  let flUsedYear = 0;
  let calamityUsedYear = 0;
  let soloUsedYear = 0;
  let disapprovedCount = 0;
  let pendingCount = 0;
  let approvedCount = 0;

  for (const app of applications) {
    const st = String(app.status || '').toLowerCase();
    if (st === 'disapproved' || st === 'rejected') disapprovedCount += 1;
    else if (st === 'pending' || st === 'recommended') pendingCount += 1;
    else if (st === 'approved') approvedCount += 1;

    if (!doesApplicationDeduct(app)) continue;

    const days = Number(app.daysWithPay > 0 ? app.daysWithPay : app.workingDaysApplied || 0);
    if (days <= 0) continue;

    const filingYear = Number(String(app.dateOfFiling || app.inclusiveDates || '').match(/20\d{2}/)?.[0] || year);
    const meta = getLeaveTypeMeta(app.leaveType);

    if (meta.pool === 'VL') {
      vlUsedTotal += days;
      if (meta.code === 'FL' && filingYear === year) flUsedYear += days;
    } else if (meta.pool === 'SL') {
      if (isTeaching) vscUsedTotal += days;
      else slUsedTotal += days;
    } else if (meta.pool === 'VSC') {
      vscUsedTotal += days;
    } else if (meta.pool === 'WL' && filingYear === year) {
      wlUsedYear += days;
    } else if (meta.pool === 'SPL' && filingYear === year) {
      splUsedYear += days;
    } else if (meta.pool === 'CALAMITY' && filingYear === year) {
      calamityUsedYear += days;
    } else if (meta.pool === 'SOLO' && filingYear === year) {
      soloUsedYear += days;
    }
  }

  return {
    employeeKey,
    year,
    personnelGroup,
    vlBase,
    slBase,
    vscBase,
    vlUsedTotal,
    slUsedTotal,
    vscUsedTotal,
    vlRemaining: Math.max(0, Number((vlBase - vlUsedTotal).toFixed(3))),
    slRemaining: Math.max(0, Number((slBase - slUsedTotal).toFixed(3))),
    vscRemaining: Math.max(0, Number((vscBase - vscUsedTotal).toFixed(3))),
    wlQuota,
    wlUsedYear,
    wlRemainingYear: Math.max(0, Number((wlQuota - wlUsedYear).toFixed(2))),
    splQuota,
    splUsedYear,
    splRemainingYear: Math.max(0, Number((splQuota - splUsedYear).toFixed(2))),
    flQuota,
    flUsedYear,
    flRemainingYear: Math.max(0, Number((flQuota - flUsedYear).toFixed(2))),
    calamityQuota,
    calamityUsedYear,
    calamityRemainingYear: Math.max(0, Number((calamityQuota - calamityUsedYear).toFixed(2))),
    soloUsedYear,
    soloRemainingYear: Math.max(0, Number((7 - soloUsedYear).toFixed(2))),
    approvedCount,
    pendingCount,
    disapprovedCount,
    totalApplications: applications.length
  };
};

// Evaluate DepEd & CSC policy compliance warnings for a draft or existing CS Form No. 6 application
export const validateLeaveCompliance = ({
  leaveType,
  dateOfFiling,
  inclusiveDates,
  workingDaysApplied,
  personnelGroup = 'Non-Teaching',
  summary = null,
  status = 'Pending',
  recommendation = 'For approval'
}) => {
  const warnings = [];
  const infos = [];
  const meta = getLeaveTypeMeta(leaveType);
  const days = Number(workingDaysApplied || 0);
  const willDeduct = status !== 'Disapproved' && recommendation !== 'Disapproval';

  if (personnelGroup === 'Teaching' && (meta.code === 'VL' || meta.code === 'FL' || meta.code === 'SPL')) {
    warnings.push(
      `Classroom Teachers fall under Proportional Vacation Pay (DO No. 53, s. 2003) and normally do not earn monthly VL/FL/SPL — use Service Credits Offset (VSC) or Wellness Leave unless reclassified as Non-Teaching.`
    );
  }

  if (meta.code === 'WL') {
    if (days > 3) {
      infos.push('DO No. 002, s. 2026: Wellness Leave allows up to 3 consecutive days per availment (or up to 5 total days staggered in a year).');
    }
    if (summary && willDeduct && days > summary.wlRemainingYear) {
      warnings.push(
        `Exceeds remaining ${summary.year} Wellness Leave pool (${summary.wlRemainingYear} day(s) left out of ${summary.wlQuota}). Excess days require VL or LWOP.`
      );
    }
  }

  if (meta.code === 'SPL' && summary && willDeduct && days > summary.splRemainingYear) {
    warnings.push(
      `Exceeds remaining ${summary.year} Special Privilege Leave (${summary.splRemainingYear} day(s) left out of 3-day annual limit under Sec. 21, Rule XVI).`
    );
  }

  if (meta.code === 'FL' && summary && willDeduct) {
    if (days > summary.flRemainingYear) {
      infos.push(`Mandatory/Forced Leave remaining compliance for ${summary.year}: ${summary.flRemainingYear} of 5 days.`);
    }
    if (days > summary.vlRemaining) {
      warnings.push(`Insufficient Vacation Leave balance (${summary.vlRemaining} available) for ${days} day(s) Forced Leave.`);
    }
  }

  if (meta.code === 'VL' && summary && willDeduct && days > summary.vlRemaining) {
    warnings.push(`Vacation Leave balance (${summary.vlRemaining} days) is less than ${days} day(s) applied — split excess to Leave Without Pay (Sec. 7.C).`);
  }

  if (meta.code === 'SL') {
    if (days > 5) {
      infos.push('Sec. 43, Rule XVI: Sick Leave exceeding 5 days requires a Medical Certificate (or executed Affidavit if no consultation was availed).');
    }
    if (summary && willDeduct) {
      const avail = personnelGroup === 'Teaching' ? summary.vscRemaining : summary.slRemaining;
      if (days > avail) {
        warnings.push(`Insufficient ${personnelGroup === 'Teaching' ? 'Service Credits' : 'Sick Leave'} balance (${avail} days left) for ${days} day(s) applied.`);
      }
    }
  }

  if (meta.code === 'CALAMITY' && summary && willDeduct && days > summary.calamityRemainingYear) {
    warnings.push(`Exceeds 5-day/year Special Emergency (Calamity) Leave limit under CSC MC No. 2, s. 2012.`);
  }

  if (days >= 30) {
    infos.push('CSC MC No. 2, s. 1985: Leave of 30+ calendar days requires clearance from money, property, and work accountabilities.');
  }

  // Advance filing check when inclusiveDates starts with YYYY-MM-DD and filing is YYYY-MM-DD
  const filingMatch = String(dateOfFiling || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const firstDateMatch = String(inclusiveDates || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (meta.advanceDays > 0 && filingMatch && firstDateMatch) {
    const fDate = new Date(`${filingMatch[1]}-${filingMatch[2]}-${filingMatch[3]}T00:00:00`);
    const startDate = new Date(`${firstDateMatch[1]}-${firstDateMatch[2]}-${firstDateMatch[3]}T00:00:00`);
    const diffDays = Math.round((startDate - fDate) / (1000 * 60 * 60 * 24));
    if (diffDays < meta.advanceDays) {
      infos.push(`Notice: Filed ${diffDays} calendar day(s) before effectivity; CSC/DepEd rules recommend ${meta.advanceDays} days advance filing whenever possible.`);
    }
  }

  return { warnings, infos, meta };
};

const MONTH_NAME_MAP = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sept: 9, sep: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12
};

const pad2 = (n) => String(n).padStart(2, '0');

export const toIsoDateString = (year, month, day) => {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return `${y}-${pad2(m)}-${pad2(d)}`;
};

const expandIsoRange = (startIso, endIso, guardLimit = 400) => {
  if (!startIso || !endIso) return [];
  const s = new Date(`${startIso}T00:00:00`);
  const e = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return [];
  const out = [];
  const cur = new Date(s);
  let guard = 0;
  while (cur <= e && guard < guardLimit) {
    out.push(toIsoDateString(cur.getFullYear(), cur.getMonth() + 1, cur.getDate()));
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return out.filter(Boolean);
};

// Parse all real DepEd CS Form No. 6 inclusiveDates formats into sorted unique YYYY-MM-DD dates.
// Handles:
// - "2026-09-28" / "2026-09-28 to 2026-10-02" / "2026-12-21, 2026-12-22"
// - "DECEMBER 23, 2026"
// - "DECEMBER 21, 22, 28, 29, 2026"
// - "JUNE 11 & 18, 2026" / "APRIL 6 & 7, 2026"
// - "December 14 - 15, 2023" / "December 20 - 22, 2023"
// - "September 20 - October 3, 2021"
export const extractLeaveDatesFromText = (inclusiveDatesStr, fallbackYear = null) => {
  const raw = String(inclusiveDatesStr || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  if (!raw) return [];

  const found = new Set();

  // 1. Extract explicit ISO ranges first: YYYY-MM-DD (to|-) YYYY-MM-DD
  let remaining = raw.replace(/(\d{4}-\d{2}-\d{2})\s*(?:-|to)\s*(\d{4}-\d{2}-\d{2})/gi, (_, sIso, eIso) => {
    expandIsoRange(sIso, eIso).forEach((d) => found.add(d));
    return ' ';
  });

  // 2. Extract standalone ISO dates: YYYY-MM-DD
  remaining = remaining.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (iso) => {
    const [y, m, d] = iso.split('-');
    const valid = toIsoDateString(y, m, d);
    if (valid) found.add(valid);
    return ' ';
  });

  // 3. Extract cross-month natural ranges like "September 20 - October 3, 2021"
  const monthKeysRegex = Object.keys(MONTH_NAME_MAP).join('|');
  const crossMonthRegex = new RegExp(
    `\\b(${monthKeysRegex})\\.?\\s+(\\d{1,2})(?:\\s*,\\s*(\\d{4}))?\\s*(?:-|to)\\s*(${monthKeysRegex})\\.?\\s+(\\d{1,2})(?:\\s*,?\\s*(\\d{4}))?\\b`,
    'gi'
  );
  const yearFallbackMatch = raw.match(/\b(19\d{2}|20\d{2})\b/);
  const defaultYear = Number(fallbackYear) || (yearFallbackMatch ? Number(yearFallbackMatch[1]) : new Date().getFullYear());

  remaining = remaining.replace(crossMonthRegex, (_, m1Str, d1, y1, m2Str, d2, y2) => {
    const m1 = MONTH_NAME_MAP[m1Str.toLowerCase()];
    const m2 = MONTH_NAME_MAP[m2Str.toLowerCase()];
    const endYear = Number(y2) || Number(y1) || defaultYear;
    const startYear = Number(y1) || (m1 > m2 ? endYear - 1 : endYear);
    const sIso = toIsoDateString(startYear, m1, d1);
    const eIso = toIsoDateString(endYear, m2, d2);
    expandIsoRange(sIso, eIso).forEach((d) => found.add(d));
    return ' ';
  });

  // 4. Extract same-month date groups/lists/ranges like "DECEMBER 21, 22, 28, 29, 2026" or "JUNE 11 & 18, 2026" or "December 14 - 15, 2023"
  const singleMonthBlockRegex = new RegExp(
    `\\b(${monthKeysRegex})\\.?\\s+([^;a-zA-Z]*?(?:\\b(?:19\\d{2}|20\\d{2})\\b)?)(?=(?:\\b(?:${monthKeysRegex})\\b)|$)`,
    'gi'
  );
  remaining = remaining.replace(singleMonthBlockRegex, (fullMatch, mStr, body) => {
    const mNum = MONTH_NAME_MAP[mStr.toLowerCase()];
    if (!mNum) return fullMatch;

    const cleanBody = String(body || '')
      .replace(/&/g, ',')
      .replace(/\band\b/gi, ',');
    const yrs = cleanBody.match(/\b(19\d{2}|20\d{2})\b/g);
    const yr = yrs && yrs.length > 0 ? Number(yrs[yrs.length - 1]) : defaultYear;

    // Strip year before parsing day tokens so "2026" is not misread, keeping track of trailing year
    const bodyWithoutYear = cleanBody.replace(/\b(19\d{2}|20\d{2})\b/g, '');

    // Same-month ranges like "14 - 15" or "20 - 22"
    const bodyAfterRanges = bodyWithoutYear.replace(/(\d{1,2})\s*(?:-|to)\s*(\d{1,2})/gi, (_, dStart, dEnd) => {
      const sIso = toIsoDateString(yr, mNum, dStart);
      const eIso = toIsoDateString(yr, mNum, dEnd);
      expandIsoRange(sIso, eIso).forEach((d) => found.add(d));
      return ' ';
    });

    // Individual day numbers like "21, 22, 28, 29" or "11, 18"
    const dayMatches = bodyAfterRanges.match(/\b(\d{1,2})\b/g) || [];
    dayMatches.forEach((dStr) => {
      const iso = toIsoDateString(yr, mNum, dStr);
      if (iso) found.add(iso);
    });

    return ' ';
  });

  // 5. Fallback for numeric MM/DD/YYYY
  remaining.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, m, d, y) => {
    const iso = toIsoDateString(y, m, d);
    if (iso) found.add(iso);
    return ' ';
  });

  return Array.from(found).sort();
};

// Given a sorted array of YYYY-MM-DD leave dates, calculate the next regular duty day (skipping Sat/Sun)
export const computeReturnToDutyDate = (sortedDates = []) => {
  if (!Array.isArray(sortedDates) || sortedDates.length === 0) return '';
  const lastIso = sortedDates[sortedDates.length - 1];
  const dt = new Date(`${lastIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + 1);
  while (dt.getDay() === 0 || dt.getDay() === 6) {
    dt.setDate(dt.getDate() + 1);
  }
  return toIsoDateString(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()) || '';
};

export const getLeaveMonitorStatus = (app, refDateStr) => {
  const ref = String(refDateStr || '').trim() || new Date().toISOString().slice(0, 10);
  const filingYear = String(app?.dateOfFiling || '').slice(0, 4);
  const dates = extractLeaveDatesFromText(app?.inclusiveDates, /^\d{4}$/.test(filingYear) ? Number(filingYear) : null);

  const statusNorm = String(app?.status || '').trim().toLowerCase();
  const recNorm = String(app?.recommendation || '').trim().toLowerCase();
  const isCancelledOrDisapproved =
    statusNorm === 'disapproved' ||
    statusNorm === 'cancelled' ||
    statusNorm === 'rejected' ||
    statusNorm === 'withdrawn' ||
    recNorm === 'disapproval' ||
    recNorm === 'disapproved';
  const isPending = !isCancelledOrDisapproved && (statusNorm === 'pending' || recNorm === 'pending');

  if (dates.length === 0) {
    return {
      dates: [],
      startDate: '',
      endDate: '',
      returnToDutyDate: '',
      state: isCancelledOrDisapproved ? 'disapproved' : 'unparsed',
      isCancelledOrDisapproved,
      isPending,
      isOnDate: false,
      isUpcoming: false,
      isCompleted: false
    };
  }

  const startDate = dates[0];
  const endDate = dates[dates.length - 1];
  const returnToDutyDate = computeReturnToDutyDate(dates);
  const isOnDate = dates.includes(ref);
  const isUpcoming = !isOnDate && dates.some((d) => d > ref);
  const isCompleted = !isOnDate && !isUpcoming && endDate < ref;

  let state = 'completed';
  if (isCancelledOrDisapproved) {
    state = 'disapproved';
  } else if (isOnDate) {
    state = isPending ? 'pending-today' : 'on-leave';
  } else if (isUpcoming) {
    state = isPending ? 'pending-upcoming' : 'scheduled';
  }

  return {
    dates,
    startDate,
    endDate,
    returnToDutyDate,
    state,
    isCancelledOrDisapproved,
    isPending,
    isOnDate,
    isUpcoming,
    isCompleted
  };
};
