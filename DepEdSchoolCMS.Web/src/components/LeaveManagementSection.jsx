import React, { useEffect, useMemo, useState } from 'react';
import {
  LEAVE_TYPES,
  classifyPersonnelLeaveGroup,
  computeEmployeeLeaveSummary,
  doesApplicationDeduct,
  getLeaveMonitorStatus,
  getLeaveTypeMeta,
  resolveMonthlySalary,
  splitFullName,
  validateLeaveCompliance
} from '../utils/depedLeaveRules';
import ClickableLeaveFormTemplate from './ClickableLeaveFormTemplate';
import OnLeaveMonitoringTab from './OnLeaveMonitoringTab';
import {
  LEAVE_SQL_MIGRATION,
  accrueMonthlyLeaveCredits,
  deleteSchoolLeaveApplication,
  getLeaveStorageStatus,
  saveSchoolLeaveApplication,
  saveSchoolLeaveBalance
} from '../services/api';

const normalizeEmpKey = (v = '') =>
  String(v || '')
    .toUpperCase()
    .replace(/[,.\s]+/g, ' ')
    .trim();

const formatMoney = (n) =>
  Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const STATUS_BADGE = {
  Approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Recommended: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  Pending: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Disapproved: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  Cancelled: 'bg-slate-600/25 text-slate-300 border-slate-500/40'
};

export default function LeaveManagementSection({
  schoolCtx,
  canEdit = false,
  currentUser = null,
  personnelList = [],
  leaveBalancesList = [],
  leaveApplicationsList = [],
  selectedEmployeeKey = '',
  setSelectedEmployeeKey,
  onReloadSchoolData,
  onOpenLogin,
  showToast
}) {
  const activeSid = String(schoolCtx?.school_id || '502792');
  const schoolName = schoolCtx?.name || `School ${activeSid}`;
  const defaultOffice = `UMINGAN II / ${schoolName.toUpperCase()}`;

  const [leaveSubView, setLeaveSubView] = useState('template'); // 'template' | 'onleave' | 'monitor'
  const [rosterSearch, setRosterSearch] = useState('');
  const [historyScope, setHistoryScope] = useState('selected'); // 'selected' | 'all'
  const [historyYearFilter, setHistoryYearFilter] = useState('ALL');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('ALL');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');
  const [showRulesDrawer, setShowRulesDrawer] = useState(false);

  // Interactive CS Form No. 6 Template state
  const [autoCalcSec7, setAutoCalcSec7] = useState(true);
  const [savingApp, setSavingApp] = useState(false);

  const emptyAppForm = {
    id: null,
    personnelId: '',
    employeeKey: '',
    officeDepartment: defaultOffice,
    lastName: '',
    firstName: '',
    middleName: '',
    dateOfFiling: new Date().toISOString().substring(0, 10),
    position: '',
    salary: '',
    personnelGroup: 'Non-Teaching',
    leaveType: 'Vacation Leave',
    leaveDetailsType: 'Within the Philippines',
    leaveDetailsSpecify: '',
    workingDaysApplied: 1,
    inclusiveDates: '',
    commutation: 'Not Requested',
    certAsOfDate: new Date().toISOString().substring(0, 10),
    vlTotalEarned: 0,
    vlLessThisApp: 0,
    vlBalance: 0,
    slTotalEarned: 0,
    slLessThisApp: 0,
    slBalance: 0,
    recommendation: 'For approval',
    disapprovalReason: '',
    approvedDaysWithPay: 1,
    approvedDaysWithoutPay: 0,
    approvedOthersSpecify: '',
    status: 'Pending',
    certifyingOfficerName: 'ERIKA MAY A. LORENZO',
    certifyingOfficerTitle: 'Administrative Officer II',
    recommendingOfficerName: schoolCtx?.principal || 'ARMANDO V. DE GUZMAN, PhD, MTh',
    recommendingOfficerTitle: 'Principal III',
    approvingOfficerName: 'ATTY. MARIA CRISTINA B. DALIGCON',
    approvingOfficerTitle: 'Senior Education Program Specialist / OIC-ASDS'
  };
  const [appForm, setAppForm] = useState(emptyAppForm);

  // Leave Balance Ledger Modal
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [savingBal, setSavingBal] = useState(false);
  const [balForm, setBalForm] = useState({
    id: null,
    personnelId: null,
    employeeKey: '',
    employeeName: '',
    position: '',
    personnelGroup: 'Non-Teaching',
    monthlySalary: 0,
    vlEarned: 15,
    slEarned: 15,
    serviceCredits: 0,
    wellnessQuota: 5,
    splQuota: 3,
    forcedLeaveQuota: 5,
    calamityQuota: 5,
    asOfDate: new Date().toISOString().substring(0, 10),
    lastAccrualMonth: new Date().toISOString().substring(0, 7),
    remarks: ''
  });

  // Printable Official CS Form No. 6 Preview Modal
  const [printableApp, setPrintableApp] = useState(null);
  const [accruing, setAccruing] = useState(false);

  const storageStatus = getLeaveStorageStatus();

  // Build unified employee directory strictly anchored to school Plantilla (Teaching & Non-Teaching Staff)
  const hasMasterPlantilla = (personnelList || []).length > 0;

  const employeeRoster = useMemo(() => {
    const map = new Map();
    const byPersonnelId = new Map();

    const ensureEntry = (keyName, seed = {}) => {
      const norm = normalizeEmpKey(keyName);
      if (!norm) return null;
      if (!map.has(norm)) {
        const entry = {
          normKey: norm,
          employeeKey: String(keyName).trim().toUpperCase(),
          displayName: String(keyName).trim(),
          position: seed.position || '',
          personnelGroup: seed.personnelGroup || classifyPersonnelLeaveGroup(seed.position || ''),
          employmentStatus: seed.employmentStatus || '',
          monthlySalary: seed.monthlySalary || 0,
          personnelId: seed.personnelId || null,
          employeeNumber: seed.employeeNumber || '',
          isPlantillaMember: Boolean(seed.isPlantillaMember),
          balanceRecord: null,
          applications: []
        };
        map.set(norm, entry);
        if (entry.personnelId) byPersonnelId.set(String(entry.personnelId), entry);
      } else {
        const cur = map.get(norm);
        if (!cur.position && seed.position) cur.position = seed.position;
        if (!cur.employmentStatus && seed.employmentStatus) cur.employmentStatus = seed.employmentStatus;
        if (!cur.monthlySalary && seed.monthlySalary) cur.monthlySalary = seed.monthlySalary;
        if (!cur.personnelId && seed.personnelId) {
          cur.personnelId = seed.personnelId;
          byPersonnelId.set(String(seed.personnelId), cur);
        }
        if (!cur.employeeNumber && seed.employeeNumber) cur.employeeNumber = seed.employeeNumber;
      }
      return map.get(norm);
    };

    for (const p of personnelList || []) {
      const pos = p.plantillaPosition || p.position || '';
      const canonicalGroup =
        p.personnelType === 'Teaching' || p.personnelType === 'Non-Teaching'
          ? p.personnelType
          : classifyPersonnelLeaveGroup(pos);
      ensureEntry(p.fullName, {
        position: pos,
        personnelGroup: canonicalGroup,
        employmentStatus: p.employmentStatus || '',
        monthlySalary: resolveMonthlySalary(p) || 0,
        personnelId: p.id,
        employeeNumber: p.employeeNumber || '',
        isPlantillaMember: true
      });
    }

    for (const b of leaveBalancesList || []) {
      const normB = normalizeEmpKey(b.employeeKey || b.employeeName);
      const matched = (b.personnelId && byPersonnelId.get(String(b.personnelId))) || map.get(normB);
      if (hasMasterPlantilla && !matched) continue;
      const item =
        matched ||
        ensureEntry(b.employeeKey || b.employeeName, {
          position: b.position,
          personnelGroup: b.personnelGroup,
          monthlySalary: b.monthlySalary,
          personnelId: b.personnelId
        });
      if (item) {
        item.balanceRecord = b;
        // Trust Plantilla personnelType over any stale balance record group to avoid count contradictions
        if (!item.isPlantillaMember && b.personnelGroup) item.personnelGroup = b.personnelGroup;
        if (b.employeeKey && !item.isPlantillaMember) item.employeeKey = b.employeeKey;
      }
    }

    for (const a of leaveApplicationsList || []) {
      const fallbackName = `${a.lastName || ''}, ${a.firstName || ''}${a.middleName ? ' ' + a.middleName : ''}`.trim();
      const normA = normalizeEmpKey(a.employeeKey || fallbackName);
      const matched = (a.personnelId && byPersonnelId.get(String(a.personnelId))) || map.get(normA);
      if (hasMasterPlantilla && !matched) continue;
      const item =
        matched ||
        ensureEntry(a.employeeKey || fallbackName, {
          position: a.position,
          personnelGroup: a.personnelGroup,
          monthlySalary: a.salary,
          personnelId: a.personnelId
        });
      if (item) item.applications.push(a);
    }

    const refYear = new Date().getFullYear();
    const list = [];
    for (const entry of map.values()) {
      entry.applications.sort(
        (a, b) =>
          String(b.dateOfFiling || '').localeCompare(String(a.dateOfFiling || '')) || Number(b.id || 0) - Number(a.id || 0)
      );
      entry.summary = computeEmployeeLeaveSummary({
        employeeKey: entry.employeeKey,
        personnelGroup: entry.personnelGroup,
        balanceRecord: entry.balanceRecord,
        applications: entry.applications,
        referenceYear: refYear
      });
      list.push(entry);
    }

    // Prioritize employees with leave filings first, then alphabetical
    return list.sort((a, b) => {
      const aHas = a.applications.length > 0;
      const bHas = b.applications.length > 0;
      if (aHas !== bHas) return aHas ? -1 : 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [personnelList, leaveBalancesList, leaveApplicationsList, hasMasterPlantilla]);

  // Unified list of leave applications belonging strictly to the canonical employee roster
  const syncedLeaveApplications = useMemo(() => {
    const out = [];
    employeeRoster.forEach((emp) => {
      emp.applications.forEach((a) => out.push(a));
    });
    return out.sort(
      (a, b) =>
        String(b.dateOfFiling || '').localeCompare(String(a.dateOfFiling || '')) ||
        Number(b.id || 0) - Number(a.id || 0)
    );
  }, [employeeRoster]);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return employeeRoster;
    return employeeRoster.filter(
      (e) =>
        e.displayName.toLowerCase().includes(q) ||
        e.position.toLowerCase().includes(q) ||
        e.employeeNumber.toLowerCase().includes(q)
    );
  }, [employeeRoster, rosterSearch]);

  const activeEmployee = useMemo(() => {
    const normSel = normalizeEmpKey(selectedEmployeeKey);
    return (
      employeeRoster.find((e) => e.normKey === normSel) ||
      filteredRoster[0] ||
      employeeRoster[0] ||
      null
    );
  }, [employeeRoster, filteredRoster, selectedEmployeeKey]);

  // Logged-in self-service match
  const myRosterEntry = useMemo(() => {
    if (!canEdit || !currentUser) return null;
    const empNo = String(currentUser.employeeNumber || '').trim();
    const usrNorm = normalizeEmpKey(currentUser.name || '');
    return (
      employeeRoster.find(
        (e) =>
          (empNo && e.employeeNumber === empNo) ||
          (usrNorm && e.normKey === usrNorm)
      ) || null
    );
  }, [canEdit, currentUser, employeeRoster]);

  // History list filtered by scope, year, type, status
  const availableYears = useMemo(() => {
    const set = new Set();
    for (const a of syncedLeaveApplications || []) {
      const m = String(a.dateOfFiling || a.inclusiveDates || '').match(/20\d{2}/);
      if (m) set.add(m[0]);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [syncedLeaveApplications]);

  const visibleHistory = useMemo(() => {
    const base =
      historyScope === 'all'
        ? syncedLeaveApplications || []
        : activeEmployee?.applications || [];
    return base
      .filter((a) => {
        if (historyYearFilter !== 'ALL') {
          const yr = String(a.dateOfFiling || a.inclusiveDates || '').match(/20\d{2}/)?.[0] || '';
          if (yr !== historyYearFilter) return false;
        }
        if (historyTypeFilter !== 'ALL') {
          const code = getLeaveTypeMeta(a.leaveType).code;
          if (code !== historyTypeFilter && a.leaveType !== historyTypeFilter) return false;
        }
        if (historyStatusFilter !== 'ALL' && String(a.status || '') !== historyStatusFilter) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          String(b.dateOfFiling || '').localeCompare(String(a.dateOfFiling || '')) || Number(b.id || 0) - Number(a.id || 0)
      );
  }, [historyScope, syncedLeaveApplications, activeEmployee, historyYearFilter, historyTypeFilter, historyStatusFilter]);

  // Compute live Section 7.A certification preview for appForm
  const draftOwnerEntry = useMemo(() => {
    const key = normalizeEmpKey(
      appForm.employeeKey || `${appForm.lastName}, ${appForm.firstName} ${appForm.middleName}`
    );
    return employeeRoster.find((e) => e.normKey === key) || activeEmployee || null;
  }, [appForm.employeeKey, appForm.lastName, appForm.firstName, appForm.middleName, employeeRoster, activeEmployee]);

  const computedSec7 = useMemo(() => {
    const meta = getLeaveTypeMeta(appForm.leaveType);
    const days = Number(appForm.workingDaysApplied || 0);
    const deducts = doesApplicationDeduct({
      status: appForm.status,
      recommendation: appForm.recommendation
    });
    const less = deducts ? days : 0;

    // Exclude current editing application ID when computing "Total Earned before this app"
    const otherApps = (draftOwnerEntry?.applications || []).filter((a) => a.id !== appForm.id);
    const baseYear = Number(String(appForm.dateOfFiling || '').match(/20\d{2}/)?.[0] || new Date().getFullYear());
    const priorSummary = computeEmployeeLeaveSummary({
      employeeKey: draftOwnerEntry?.employeeKey || appForm.employeeKey,
      personnelGroup: appForm.personnelGroup || draftOwnerEntry?.personnelGroup || 'Non-Teaching',
      balanceRecord: draftOwnerEntry?.balanceRecord || null,
      applications: otherApps,
      referenceYear: baseYear
    });

    let vlEarnedBefore = priorSummary.vlRemaining;
    let vlLess = 0;
    let vlAfter = vlEarnedBefore;
    let slEarnedBefore =
      (appForm.personnelGroup || priorSummary.personnelGroup) === 'Teaching'
        ? priorSummary.vscRemaining
        : priorSummary.slRemaining;
    let slLess = 0;
    let slAfter = slEarnedBefore;

    if (meta.pool === 'VL') {
      vlLess = less;
      vlAfter = Math.max(0, Number((vlEarnedBefore - vlLess).toFixed(3)));
    } else if (meta.pool === 'SL' || meta.pool === 'VSC') {
      slLess = less;
      slAfter = Math.max(0, Number((slEarnedBefore - slLess).toFixed(3)));
    } else if (meta.pool === 'WL') {
      vlEarnedBefore = priorSummary.wlRemainingYear;
      vlLess = less;
      vlAfter = Math.max(0, Number((vlEarnedBefore - vlLess).toFixed(2)));
    } else if (meta.pool === 'SPL') {
      vlEarnedBefore = priorSummary.splRemainingYear;
      vlLess = less;
      vlAfter = Math.max(0, Number((vlEarnedBefore - vlLess).toFixed(2)));
    } else if (meta.pool === 'CALAMITY') {
      vlEarnedBefore = priorSummary.calamityRemainingYear;
      vlLess = less;
      vlAfter = Math.max(0, Number((vlEarnedBefore - vlLess).toFixed(2)));
    }

    const compliance = validateLeaveCompliance({
      leaveType: appForm.leaveType,
      dateOfFiling: appForm.dateOfFiling,
      inclusiveDates: appForm.inclusiveDates,
      workingDaysApplied: days,
      personnelGroup: appForm.personnelGroup || priorSummary.personnelGroup,
      summary: priorSummary,
      status: appForm.status,
      recommendation: appForm.recommendation
    });

    return {
      priorSummary,
      vlEarnedBefore,
      vlLess,
      vlAfter,
      slEarnedBefore,
      slLess,
      slAfter,
      compliance
    };
  }, [appForm, draftOwnerEntry]);

  // Auto-populate Interactive CS Form No. 6 template when opening tab (signed-in staff first, else active roster entry)
  useEffect(() => {
    const target = myRosterEntry || activeEmployee;
    if (!target) return;
    setAppForm((prev) => {
      if (prev.id || (prev.employeeKey && normalizeEmpKey(prev.employeeKey) === normalizeEmpKey(target.employeeKey))) {
        return prev;
      }
      if (prev.employeeKey && selectedEmployeeKey && normalizeEmpKey(prev.employeeKey) !== normalizeEmpKey(selectedEmployeeKey)) {
        // Sync if user picked another employee from Plantilla
      } else if (prev.employeeKey) {
        return prev;
      }
      const parts = splitFullName(target.employeeKey || target.displayName || '');
      const pGroup = target.personnelGroup || classifyPersonnelLeaveGroup(target.position || '');
      const defLeave = pGroup === 'Teaching' ? 'Wellness Leave' : 'Vacation Leave';
      return {
        ...emptyAppForm,
        personnelId: target.personnelId || '',
        employeeKey: target.employeeKey || '',
        officeDepartment: defaultOffice,
        lastName: parts.lastName,
        firstName: parts.firstName,
        middleName: parts.middleName,
        position: target.position || '',
        salary: target.monthlySalary || '',
        personnelGroup: pGroup,
        leaveType: defLeave,
        leaveDetailsType: defLeave === 'Wellness Leave' ? 'Others' : 'Within the Philippines',
        leaveDetailsSpecify: defLeave === 'Wellness Leave' ? 'WELLNESS LEAVE (CSC MC No. 01 / DO No. 002, s. 2026)' : '',
        recommendingOfficerName: schoolCtx?.principal || emptyAppForm.recommendingOfficerName
      };
    });
  }, [myRosterEntry, activeEmployee, selectedEmployeeKey]);

  // Pre-fill Interactive Clickable CS Form No. 6 Template for filing new leave
  const openNewApplicationModal = (targetEntry = activeEmployee) => {
    const chosen = targetEntry || myRosterEntry || activeEmployee;
    const nameParts = splitFullName(chosen?.employeeKey || chosen?.displayName || '');
    const pGroup = chosen?.personnelGroup || classifyPersonnelLeaveGroup(chosen?.position || '');
    const defaultLeave = pGroup === 'Teaching' ? 'Wellness Leave' : 'Vacation Leave';
    const principalLine = schoolCtx?.principal || 'ARMANDO V. DE GUZMAN, PhD, MTh';
    setAutoCalcSec7(true);
    if (chosen?.employeeKey && setSelectedEmployeeKey) setSelectedEmployeeKey(chosen.employeeKey);
    setAppForm({
      ...emptyAppForm,
      personnelId: chosen?.personnelId || '',
      employeeKey: chosen?.employeeKey || '',
      officeDepartment: defaultOffice,
      lastName: nameParts.lastName,
      firstName: nameParts.firstName,
      middleName: nameParts.middleName,
      position: chosen?.position || '',
      salary: chosen?.monthlySalary || '',
      personnelGroup: pGroup,
      leaveType: defaultLeave,
      leaveDetailsType: defaultLeave === 'Wellness Leave' ? 'Others' : 'Within the Philippines',
      leaveDetailsSpecify: defaultLeave === 'Wellness Leave' ? 'WELLNESS LEAVE (CSC MC No. 01 / DO No. 002, s. 2026)' : '',
      recommendingOfficerName: principalLine,
      status: 'Pending'
    });
    setLeaveSubView('template');
  };

  const openEditApplicationModal = (app) => {
    setAutoCalcSec7(false);
    setAppForm({
      ...emptyAppForm,
      ...app,
      salary: app.salary ?? '',
      workingDaysApplied: app.workingDaysApplied ?? 1
    });
    setLeaveSubView('template');
  };

  const handleSelectComposerEmployee = (empKey) => {
    const found = employeeRoster.find((e) => e.employeeKey === empKey);
    if (!found) return;
    if (setSelectedEmployeeKey) setSelectedEmployeeKey(found.employeeKey);
    const parts = splitFullName(found.employeeKey || found.displayName);
    setAppForm((prev) => ({
      ...prev,
      id: null,
      personnelId: found.personnelId || '',
      employeeKey: found.employeeKey,
      lastName: parts.lastName,
      firstName: parts.firstName,
      middleName: parts.middleName,
      position: found.position || prev.position,
      salary: found.monthlySalary || prev.salary,
      personnelGroup: found.personnelGroup || classifyPersonnelLeaveGroup(found.position || '')
    }));
  };

  const handleSaveApplication = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!appForm.lastName.trim() || !appForm.firstName.trim()) {
      showToast('Applicant Last Name and First Name are required.', 'error');
      return;
    }
    setSavingApp(true);
    try {
      const empKey = `${appForm.lastName.trim()}, ${appForm.firstName.trim()}${
        appForm.middleName.trim() ? ' ' + appForm.middleName.trim() : ''
      }`.toUpperCase();

      const useAuto = autoCalcSec7;
      const payload = {
        ...appForm,
        employeeKey: empKey,
        salary: Number(appForm.salary || 0),
        workingDaysApplied: Number(appForm.workingDaysApplied || 1),
        vlTotalEarned: useAuto ? computedSec7.vlEarnedBefore : Number(appForm.vlTotalEarned || 0),
        vlLessThisApp: useAuto ? computedSec7.vlLess : Number(appForm.vlLessThisApp || 0),
        vlBalance: useAuto ? computedSec7.vlAfter : Number(appForm.vlBalance || 0),
        slTotalEarned: useAuto ? computedSec7.slEarnedBefore : Number(appForm.slTotalEarned || 0),
        slLessThisApp: useAuto ? computedSec7.slLess : Number(appForm.slLessThisApp || 0),
        slBalance: useAuto ? computedSec7.slAfter : Number(appForm.slBalance || 0),
        approvedDaysWithPay:
          appForm.status === 'Disapproved'
            ? 0
            : Number(appForm.approvedDaysWithPay ?? appForm.workingDaysApplied ?? 0),
        approvedDaysWithoutPay: Number(appForm.approvedDaysWithoutPay || 0)
      };

      const saved = await saveSchoolLeaveApplication(activeSid, payload);

      // Ensure employee has a baseline leave balance ledger automatically so their running balances always track
      const hasBal = (leaveBalancesList || []).some(
        (b) => normalizeEmpKey(b.employeeKey || b.employeeName) === normalizeEmpKey(empKey)
      );
      if (!hasBal) {
        const isT = (appForm.personnelGroup || 'Non-Teaching') === 'Teaching';
        await saveSchoolLeaveBalance(activeSid, {
          personnelId: appForm.personnelId || null,
          employeeKey: empKey,
          employeeName: empKey,
          position: appForm.position || '',
          personnelGroup: isT ? 'Teaching' : 'Non-Teaching',
          monthlySalary: Number(appForm.salary || 0),
          vlEarned: isT ? 0 : 15,
          slEarned: isT ? 0 : 15,
          serviceCredits: isT ? 10 : 0,
          wellnessQuota: 5,
          splQuota: 3,
          forcedLeaveQuota: isT ? 0 : 5,
          calamityQuota: 5,
          asOfDate: appForm.dateOfFiling || new Date().toISOString().substring(0, 10),
          lastAccrualMonth: new Date().toISOString().substring(0, 7),
          remarks: 'Auto-created leave ledger upon CS Form No. 6 filing'
        });
      }

      if (setSelectedEmployeeKey) setSelectedEmployeeKey(saved.employeeKey || empKey);
      if (onReloadSchoolData) await onReloadSchoolData(activeSid);
      setLeaveSubView('monitor');
      setHistoryScope('selected');
      showToast(
        appForm.id
          ? `Updated CS Form No. 6 application for ${empKey}.`
          : `Submitted CS Form No. 6 application (${saved.leaveType}) for ${empKey}.`,
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Failed to save leave application.', 'error');
    } finally {
      setSavingApp(false);
    }
  };

  const handleQuickDecision = async (app, nextStatus) => {
    if (!canEdit) return;
    try {
      const empEntry = employeeRoster.find(
        (e) => normalizeEmpKey(e.employeeKey) === normalizeEmpKey(app.employeeKey || `${app.lastName}, ${app.firstName}`)
      );
      const otherApps = (empEntry?.applications || []).filter((x) => x.id !== app.id);
      const yr = Number(String(app.dateOfFiling || '').match(/20\d{2}/)?.[0] || new Date().getFullYear());
      const prior = computeEmployeeLeaveSummary({
        employeeKey: app.employeeKey,
        personnelGroup: app.personnelGroup || empEntry?.personnelGroup || 'Non-Teaching',
        balanceRecord: empEntry?.balanceRecord || null,
        applications: otherApps,
        referenceYear: yr
      });
      const meta = getLeaveTypeMeta(app.leaveType);
      const days = Number(app.workingDaysApplied || 0);
      const isDisapproved = nextStatus === 'Disapproved';
      const less = isDisapproved ? 0 : days;

      let vlTotal = app.vlTotalEarned;
      let vlLess = app.vlLessThisApp;
      let vlBal = app.vlBalance;
      let slTotal = app.slTotalEarned;
      let slLess = app.slLessThisApp;
      let slBal = app.slBalance;

      if (meta.pool === 'VL') {
        vlTotal = prior.vlRemaining;
        vlLess = less;
        vlBal = Math.max(0, Number((vlTotal - vlLess).toFixed(3)));
      } else if (meta.pool === 'SL' || meta.pool === 'VSC') {
        slTotal = (app.personnelGroup || prior.personnelGroup) === 'Teaching' ? prior.vscRemaining : prior.slRemaining;
        slLess = less;
        slBal = Math.max(0, Number((slTotal - slLess).toFixed(3)));
      } else if (meta.pool === 'WL') {
        vlTotal = prior.wlRemainingYear;
        vlLess = less;
        vlBal = Math.max(0, Number((vlTotal - vlLess).toFixed(2)));
      } else if (meta.pool === 'SPL') {
        vlTotal = prior.splRemainingYear;
        vlLess = less;
        vlBal = Math.max(0, Number((vlTotal - vlLess).toFixed(2)));
      }

      await saveSchoolLeaveApplication(activeSid, {
        ...app,
        status: nextStatus,
        recommendation: isDisapproved ? 'Disapproval' : 'For approval',
        disapprovalReason: isDisapproved ? app.disapprovalReason || 'Exigency of Service' : '',
        approvedDaysWithPay: isDisapproved ? 0 : days,
        approvedDaysWithoutPay: 0,
        approvedOthersSpecify: isDisapproved
          ? 'Disapproved in the exigency of service (0 credits deducted per Sec. 25, Rule XVI)'
          : app.approvedOthersSpecify,
        vlTotalEarned: vlTotal,
        vlLessThisApp: vlLess,
        vlBalance: vlBal,
        slTotalEarned: slTotal,
        slLessThisApp: slLess,
        slBalance: slBal
      });
      if (onReloadSchoolData) await onReloadSchoolData(activeSid);
      showToast(`Leave marked ${nextStatus}; Sec. 7.A & running balances recalculated.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update leave status.', 'error');
    }
  };

  const handleDeleteApp = async (app) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete CS Form No. 6 record (${app.leaveType} — ${app.inclusiveDates}) for ${app.employeeKey}? Any deducted credits are automatically restored.`)) {
      return;
    }
    try {
      await deleteSchoolLeaveApplication(activeSid, app.id);
      if (onReloadSchoolData) await onReloadSchoolData(activeSid);
      showToast('Leave record deleted & balance automatically restored.', 'success');
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const openEditBalanceModal = (targetEntry = activeEmployee) => {
    const existing = targetEntry?.balanceRecord;
    const pGroup = existing?.personnelGroup || targetEntry?.personnelGroup || 'Non-Teaching';
    const isT = pGroup === 'Teaching';
    setBalForm({
      id: existing?.id || null,
      personnelId: existing?.personnelId || targetEntry?.personnelId || null,
      employeeKey: existing?.employeeKey || targetEntry?.employeeKey || '',
      employeeName: existing?.employeeName || targetEntry?.displayName || '',
      position: existing?.position || targetEntry?.position || '',
      personnelGroup: pGroup,
      monthlySalary: existing?.monthlySalary || targetEntry?.monthlySalary || 0,
      vlEarned: existing?.vlEarned ?? (isT ? 0 : 15),
      slEarned: existing?.slEarned ?? (isT ? 0 : 15),
      serviceCredits: existing?.serviceCredits ?? (isT ? 10 : 0),
      wellnessQuota: existing?.wellnessQuota ?? 5,
      splQuota: existing?.splQuota ?? 3,
      forcedLeaveQuota: existing?.forcedLeaveQuota ?? (isT ? 0 : 5),
      calamityQuota: existing?.calamityQuota ?? 5,
      asOfDate: existing?.asOfDate || new Date().toISOString().substring(0, 10),
      lastAccrualMonth: existing?.lastAccrualMonth || new Date().toISOString().substring(0, 7),
      remarks: existing?.remarks || ''
    });
    setShowBalanceModal(true);
  };

  const handleSaveBalance = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    setSavingBal(true);
    try {
      const saved = await saveSchoolLeaveBalance(activeSid, balForm);
      if (setSelectedEmployeeKey) setSelectedEmployeeKey(saved.employeeKey);
      if (onReloadSchoolData) await onReloadSchoolData(activeSid);
      setShowBalanceModal(false);
      showToast(`Leave credits ledger saved for ${saved.employeeName}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save leave ledger.', 'error');
    } finally {
      setSavingBal(false);
    }
  };

  const handleAutoAccrueMonthly = async () => {
    if (!canEdit) return;
    const currentMonth = new Date().toISOString().substring(0, 7);
    setAccruing(true);
    try {
      const res = await accrueMonthlyLeaveCredits(activeSid, currentMonth);
      if (onReloadSchoolData) await onReloadSchoolData(activeSid);
      if ((res?.accruedCount || 0) > 0) {
        showToast(
          `Automated Monthly Accrual (${res.targetMonth}): +1.25 VL & +1.25 SL credited to ${res.accruedCount} Non-Teaching personnel (Rule XVI, EO 292).`,
          'success'
        );
      } else {
        showToast(`All Non-Teaching personnel ledgers are already accrued for ${res?.targetMonth || currentMonth}.`, 'info');
      }
    } catch (err) {
      showToast(err.message || 'Monthly accrual failed.', 'error');
    } finally {
      setAccruing(false);
    }
  };

  const handleExportLeaveCsv = () => {
    const headers = [
      'Employee Name',
      'Position',
      'Group',
      'Salary',
      'Date of Filing',
      'Leave Type',
      'Working Days',
      'Inclusive Dates',
      'Commutation',
      'Status',
      'Recommendation',
      'Disapproval Reason',
      'VL/Pool Earned',
      'Less This App',
      'Remaining Bal',
      'Certifying AO',
      'Recommending Officer',
      'Approving Officer'
    ];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = visibleHistory.map((a) => [
      a.employeeKey || `${a.lastName}, ${a.firstName} ${a.middleName}`,
      a.position,
      a.personnelGroup,
      a.salary,
      a.dateOfFiling,
      a.leaveType + (a.leaveDetailsSpecify ? ` (${a.leaveDetailsSpecify})` : ''),
      a.workingDaysApplied,
      a.inclusiveDates,
      a.commutation,
      a.status,
      a.recommendation,
      a.disapprovalReason,
      a.vlTotalEarned || a.slTotalEarned || 0,
      a.vlLessThisApp || a.slLessThisApp || 0,
      a.vlBalance || a.slBalance || 0,
      `${a.certifyingOfficerName} (${a.certifyingOfficerTitle})`,
      `${a.recommendingOfficerName} (${a.recommendingOfficerTitle})`,
      `${a.approvingOfficerName} (${a.approvingOfficerTitle})`
    ]);
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CS_Form_6_Leave_History_${activeSid}_${new Date().toISOString().substring(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${visibleHistory.length} leave history records to CSV.`, 'success');
  };

  const handleCopySql = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(LEAVE_SQL_MIGRATION);
      showToast('Copied Supabase SQL migration for leave_balances & leave_applications.', 'success');
    }
  };

  const totalPendingSchool = (leaveApplicationsList || []).filter((a) => a.status === 'Pending' || a.status === 'Recommended').length;
  const totalApprovedSchool = (leaveApplicationsList || []).filter((a) => a.status === 'Approved').length;

  return (
    <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
              Civil Service Form No. 6 (Revised 2020, Annex A) • DepEd Automated Leave System
            </span>
            <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
              School ID: {activeSid} • {leaveApplicationsList.length} Filings ({totalApprovedSchool} Approved{totalPendingSchool > 0 ? `, ${totalPendingSchool} Pending` : ''})
            </span>
          </div>
          <h3 className="text-xl md:text-2xl font-black text-white mt-1.5 flex items-center gap-2">
            <span>🏖️</span>
            <span>Automated Leave Credits &amp; CS Form No. 6 History</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 max-w-3xl leading-relaxed">
            Grounded on E.O. No. 292 (Rule XVI), DepEd Order No. 53, s. 2003 (Teacher PVP / Service Credits), and CSC MC No. 01 / DepEd Order No. 002, s. 2026 (5-Day Wellness Leave).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRulesDrawer((v) => !v)}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-3.5 py-2.5 rounded-xl text-xs transition flex items-center gap-1.5"
          >
            <span>📘</span>
            <span>DepEd Leave Memos</span>
          </button>
          <button
            type="button"
            onClick={handleExportLeaveCsv}
            className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 font-black px-3.5 py-2.5 rounded-xl text-xs transition flex items-center gap-1.5"
          >
            <span>📥</span>
            <span>Export CSV</span>
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                disabled={accruing}
                onClick={handleAutoAccrueMonthly}
                className="bg-sky-600/25 hover:bg-sky-600 text-sky-200 hover:text-white border border-sky-500/40 font-black px-3.5 py-2.5 rounded-xl text-xs transition flex items-center gap-1.5 disabled:opacity-50"
                title="Automatically add +1.25 VL & +1.25 SL for all Non-Teaching personnel for the current month"
              >
                <span>⚡</span>
                <span>{accruing ? 'Accruing...' : '+1.25 Monthly Accrual'}</span>
              </button>
              <button
                type="button"
                onClick={() => openNewApplicationModal(activeEmployee)}
                className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 flex items-center gap-1.5 transition"
              >
                <span>📝</span>
                <span>File CS Form No. 6</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Prominent Workspace Switcher: Clickable Template vs Monitor & History */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 p-2 rounded-2xl border border-slate-800 print:hidden">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setLeaveSubView('template')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center gap-2 ${
              leaveSubView === 'template'
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <span>📝</span>
            <span>Clickable CS Form No. 6 Template</span>
          </button>
          <button
            type="button"
            onClick={() => setLeaveSubView('onleave')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center gap-2 ${
              leaveSubView === 'onleave'
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <span>🚦</span>
            <span>
              On-Leave Monitoring System (
              {
                (syncedLeaveApplications || []).filter((a) => {
                  const st = getLeaveMonitorStatus(a, new Date().toISOString().slice(0, 10));
                  return !st.isCancelledOrDisapproved && (st.isOnDate || st.isUpcoming);
                }).length
              }
              )
            </span>
          </button>
          <button
            type="button"
            onClick={() => setLeaveSubView('monitor')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center gap-2 ${
              leaveSubView === 'monitor'
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <span>📊</span>
            <span>Leave Credits Monitor &amp; History ({syncedLeaveApplications.length})</span>
          </button>
        </div>
        <span className="text-[11px] text-slate-400 px-2">
          {leaveSubView === 'template'
            ? 'Zero-typing interactive form — staff info & leave credits pre-fill automatically.'
            : leaveSubView === 'onleave'
              ? 'Real-time attendance tracker, overlapping leave alerts & class reliever monitor.'
              : 'Track balances, monthly accruals (+1.25 VL/SL), and chronological filing records.'}
        </span>
      </div>

      {/* Non-blocking Supabase schema upgrade note if running over cloud bridge before SQL migration */}
      {storageStatus.cloudBridge && (
        <div className="bg-amber-950/50 border border-amber-500/40 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
          <span>
            ☁️ <strong>Online Cloud Sync Active (Bridge Mode):</strong> All leaves are saving to Supabase online storage. For dedicated SQL analytics tables, run the updated <code className="text-amber-300 font-mono">supabase_setup.sql</code> in Supabase SQL Editor.
          </span>
          <button
            type="button"
            onClick={handleCopySql}
            className="bg-amber-400 text-slate-950 font-black px-3 py-1.5 rounded-lg text-[11px] uppercase whitespace-nowrap hover:bg-amber-300 transition"
          >
            📋 Copy Leave SQL
          </button>
        </div>
      )}

      {/* Signed-in Personnel Self-Service Quick Banner */}
      {canEdit && myRosterEntry && (
        <div className="bg-gradient-to-r from-emerald-950/70 via-blue-950/70 to-slate-900/90 border border-emerald-500/40 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
              👤 Signed-In Personnel Leave Quick-Track
            </span>
            <div className="text-sm font-black text-white">
              {myRosterEntry.displayName}{' '}
              <span className="text-xs font-semibold text-slate-300">({myRosterEntry.position || 'School Personnel'} • {myRosterEntry.personnelGroup})</span>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-bold pt-0.5">
              {myRosterEntry.personnelGroup === 'Teaching' ? (
                <span className="bg-slate-950/80 text-emerald-300 px-2.5 py-0.5 rounded border border-emerald-500/30">
                  VSC Balance: {myRosterEntry.summary.vscRemaining}d
                </span>
              ) : (
                <>
                  <span className="bg-slate-950/80 text-emerald-300 px-2.5 py-0.5 rounded border border-emerald-500/30">
                    VL: {myRosterEntry.summary.vlRemaining}d
                  </span>
                  <span className="bg-slate-950/80 text-sky-300 px-2.5 py-0.5 rounded border border-sky-500/30">
                    SL: {myRosterEntry.summary.slRemaining}d
                  </span>
                  <span className="bg-slate-950/80 text-amber-300 px-2.5 py-0.5 rounded border border-amber-500/30">
                    SPL: {myRosterEntry.summary.splRemainingYear}/{myRosterEntry.summary.splQuota}d left
                  </span>
                </>
              )}
              <span className="bg-slate-950/80 text-purple-300 px-2.5 py-0.5 rounded border border-purple-500/30">
                Wellness: {myRosterEntry.summary.wlRemainingYear}/{myRosterEntry.summary.wlQuota}d left
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setHistoryScope('selected');
                if (setSelectedEmployeeKey) setSelectedEmployeeKey(myRosterEntry.employeeKey);
              }}
              className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition"
            >
              View My History ({myRosterEntry.applications.length})
            </button>
            <button
              type="button"
              onClick={() => openNewApplicationModal(myRosterEntry)}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs uppercase transition"
            >
              + File My Leave
            </button>
          </div>
        </div>
      )}

      {/* Collapsible DepEd Memos & Policy Quick Guide */}
      {showRulesDrawer && (
        <div className="bg-slate-900/90 border border-blue-500/30 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="text-xs font-black uppercase text-blue-300 tracking-wider">
              📘 Official DepEd &amp; CSC Leave Policy Reference (Automated Enforcement Rules)
            </h4>
            <button onClick={() => setShowRulesDrawer(false)} className="text-slate-400 hover:text-white text-xs font-bold">
              ✕ Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="font-black text-amber-300">Non-Teaching (EO 292 Rule XVI)</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Earns <strong>1.25 VL + 1.25 SL/month</strong> (15d/yr). Mandatory 5-day <strong>Forced Leave</strong> (Sec. 25) deducts from VL unless disapproved for <em>Exigency of Service</em>. <strong>SPL</strong> = 3 days/yr (non-cumulative).
              </p>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="font-black text-emerald-300">Teachers (DepEd Order No. 53, s. 2003)</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Classroom teachers enjoy <strong>Proportional Vacation Pay (PVP)</strong> instead of VL/SL. They earn <strong>Vacation Service Credits (VSC)</strong> for authorized break/weekend work to offset absences.
              </p>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="font-black text-purple-300">Wellness Leave (CSC MC 01 / DO 002, s. 2026)</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Separate <strong>5 days/year</strong> for ALL DepEd personnel (Teaching &amp; Non-Teaching). Up to 3 consecutive days or staggered; non-cumulative, non-commutable, filed 5 days prior except emergencies.
              </p>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="font-black text-sky-300">Special &amp; Statutory Leaves</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Calamity Leave (5d/yr, CSC MC 2 s. 2012), Maternity (105d RA 11210), Paternity (7d RA 8187), Solo Parent (7d RA 8972), VAWC (10d RA 9262), Magna Carta Women (60d RA 9710), 30+ day Clearance (CSC MC 2 s. 1985).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Switcher */}
      {leaveSubView === 'template' && (
        <ClickableLeaveFormTemplate
          canEdit={canEdit}
          employeeRoster={employeeRoster}
          activeEmployee={activeEmployee}
          appForm={appForm}
          setAppForm={setAppForm}
          computedSec7={computedSec7}
          autoCalcSec7={autoCalcSec7}
          setAutoCalcSec7={setAutoCalcSec7}
          savingApp={savingApp}
          onSelectEmployeeKey={handleSelectComposerEmployee}
          onSubmitApplication={handleSaveApplication}
          onResetNew={() => openNewApplicationModal(myRosterEntry || activeEmployee)}
          onOpenRequestLogin={onOpenLogin}
          onBackToHistory={() => setLeaveSubView('monitor')}
        />
      )}

      {leaveSubView === 'onleave' && (
        <OnLeaveMonitoringTab
          schoolName={schoolName}
          canEdit={canEdit}
          employeeRoster={employeeRoster}
          personnelList={personnelList}
          leaveApplicationsList={syncedLeaveApplications}
          onPrintForm={(app) => setPrintableApp(app)}
          onQuickDecision={handleQuickDecision}
          onInspectEmployee={(empKey) => {
            if (setSelectedEmployeeKey) setSelectedEmployeeKey(empKey);
            setHistoryScope('selected');
            setLeaveSubView('monitor');
          }}
          onOpenNewLeaveForm={() => openNewApplicationModal(myRosterEntry || activeEmployee)}
          showToast={showToast}
        />
      )}

      {leaveSubView === 'monitor' && (
        /* Main Split Grid: Left Employee Roster | Right Balance Cards + History */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Employee Roster & Live Credit Badges */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase text-amber-300 tracking-wider">
                Personnel Leave Directory ({employeeRoster.length})
              </h4>
              <button
                type="button"
                onClick={() => setHistoryScope(historyScope === 'all' ? 'selected' : 'all')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border transition ${
                  historyScope === 'all'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {historyScope === 'all' ? 'Showing All Staff' : 'Show All History'}
              </button>
            </div>

            <input
              type="text"
              placeholder="Search personnel name, position..."
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none"
            />

            <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
              {filteredRoster.map((emp) => {
                const isSelected = activeEmployee?.normKey === emp.normKey && historyScope === 'selected';
                const isT = emp.personnelGroup === 'Teaching';
                return (
                  <button
                    key={emp.normKey}
                    type="button"
                    onClick={() => {
                      setHistoryScope('selected');
                      if (setSelectedEmployeeKey) setSelectedEmployeeKey(emp.employeeKey);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition space-y-1.5 ${
                      isSelected
                        ? 'bg-amber-400/15 border-amber-400 shadow-md shadow-amber-400/10'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">{emp.displayName}</div>
                        <div className="text-[10px] text-slate-400 truncate">{emp.position || 'School Personnel'}</div>
                      </div>
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase whitespace-nowrap border ${
                          isT
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                        }`}
                      >
                        {isT ? 'Teaching' : 'Non-Teach'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      {isT ? (
                        <span className="text-emerald-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                          VSC: {emp.summary.vscRemaining}d
                        </span>
                      ) : (
                        <>
                          <span className="text-emerald-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                            VL: {emp.summary.vlRemaining}d
                          </span>
                          <span className="text-sky-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                            SL: {emp.summary.slRemaining}d
                          </span>
                        </>
                      )}
                      <span className="text-purple-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                        WL: {emp.summary.wlRemainingYear}d
                      </span>
                      <span className="text-slate-400 ml-auto">
                        {emp.applications.length} {emp.applications.length === 1 ? 'filing' : 'filings'}
                      </span>
                    </div>
                  </button>
                );
              })}
              {filteredRoster.length === 0 && (
                <p className="text-xs text-slate-500 italic text-center py-6">No matching personnel found.</p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Live Employee Balance Dashboard & Chronological History */}
        <div className="lg:col-span-8 space-y-5">
          {/* Active Employee Balance Card */}
          {activeEmployee && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                      Automated Leave Ledger ({activeEmployee.summary.year})
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {activeEmployee.personnelGroup === 'Teaching'
                        ? 'Classroom Teaching (PVP & Service Credits)'
                        : 'Non-Teaching / Admin (1.25 VL & 1.25 SL/mo)'}
                    </span>
                  </div>
                  <h4 className="text-lg font-black text-white mt-0.5">{activeEmployee.displayName}</h4>
                  <p className="text-xs text-slate-400">
                    Position: <strong className="text-slate-200">{activeEmployee.position || 'N/A'}</strong> • Monthly Salary:{' '}
                    <strong className="text-emerald-300">
                      {activeEmployee.monthlySalary ? `₱${formatMoney(activeEmployee.monthlySalary)}` : 'N/A'}
                    </strong>
                    {activeEmployee.balanceRecord?.lastAccrualMonth && (
                      <> • Last Accrual: <strong className="text-sky-300">{activeEmployee.balanceRecord.lastAccrualMonth}</strong></>
                    )}
                  </p>
                </div>

                {canEdit && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditBalanceModal(activeEmployee)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold px-3 py-2 rounded-xl text-xs transition"
                    >
                      ⚖️ Adjust Credits
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewApplicationModal(activeEmployee)}
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs transition"
                    >
                      + Apply Leave (CS Form 6)
                    </button>
                  </div>
                )}
              </div>

              {/* Balance Quota Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {activeEmployee.personnelGroup === 'Teaching' ? (
                  <>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-emerald-500/30">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Vacation Service Credits</div>
                      <div className="text-xl font-black text-emerald-300 font-mono mt-0.5">
                        {activeEmployee.summary.vscRemaining}d
                      </div>
                      <div className="text-[10px] text-slate-500">Earned {activeEmployee.summary.vscBase}d • Used {activeEmployee.summary.vscUsedTotal}d</div>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-blue-500/30">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">PVP Status (DO 53)</div>
                      <div className="text-sm font-black text-blue-300 mt-1">Covered</div>
                      <div className="text-[10px] text-slate-500">Summer/Break Pay</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-emerald-500/30">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Vacation Leave (VL)</div>
                      <div className="text-xl font-black text-emerald-300 font-mono mt-0.5">
                        {activeEmployee.summary.vlRemaining}d
                      </div>
                      <div className="text-[10px] text-slate-500">Base {activeEmployee.summary.vlBase}d • Less {activeEmployee.summary.vlUsedTotal}d</div>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-sky-500/30">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Sick Leave (SL)</div>
                      <div className="text-xl font-black text-sky-300 font-mono mt-0.5">
                        {activeEmployee.summary.slRemaining}d
                      </div>
                      <div className="text-[10px] text-slate-500">Base {activeEmployee.summary.slBase}d • Less {activeEmployee.summary.slUsedTotal}d</div>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-amber-500/30">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Mandatory Forced ({activeEmployee.summary.year})</div>
                      <div className="text-xl font-black text-amber-300 font-mono mt-0.5">
                        {activeEmployee.summary.flUsedYear}/{activeEmployee.summary.flQuota}d
                      </div>
                      <div className="text-[10px] text-slate-500">{activeEmployee.summary.flRemainingYear}d left to comply</div>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-500/30">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Special Privilege ({activeEmployee.summary.year})</div>
                      <div className="text-xl font-black text-indigo-300 font-mono mt-0.5">
                        {activeEmployee.summary.splRemainingYear}/{activeEmployee.summary.splQuota}d
                      </div>
                      <div className="text-[10px] text-slate-500">Used {activeEmployee.summary.splUsedYear}d (Sec. 21)</div>
                    </div>
                  </>
                )}
                <div className="bg-slate-950/80 p-3 rounded-xl border border-purple-500/30">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Wellness ({activeEmployee.summary.year})</div>
                  <div className="text-xl font-black text-purple-300 font-mono mt-0.5">
                    {activeEmployee.summary.wlRemainingYear}/{activeEmployee.summary.wlQuota}d
                  </div>
                  <div className="text-[10px] text-slate-500">DO 002 s. 2026 (Used {activeEmployee.summary.wlUsedYear}d)</div>
                </div>
                {activeEmployee.personnelGroup === 'Teaching' && (
                  <div className="bg-slate-950/80 p-3 rounded-xl border border-rose-500/30">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Calamity ({activeEmployee.summary.year})</div>
                    <div className="text-xl font-black text-rose-300 font-mono mt-0.5">
                      {activeEmployee.summary.calamityRemainingYear}/{activeEmployee.summary.calamityQuota}d
                    </div>
                    <div className="text-[10px] text-slate-500">CSC MC 2, s. 2012</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Leave History Filters + Chronological Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-white uppercase tracking-wide">
                  {historyScope === 'all'
                    ? `All School Leave Filings (${visibleHistory.length})`
                    : `Leave Filing History — ${activeEmployee?.displayName || 'Select Personnel'} (${visibleHistory.length})`}
                </h4>
                <p className="text-[11px] text-slate-400">
                  Click <strong>CS Form 6</strong> on any row to preview &amp; print the official Revised 2020 form. Disapproved (Exigency) items deduct 0 credits.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  value={historyYearFilter}
                  onChange={(e) => setHistoryYearFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-bold"
                >
                  <option value="ALL">All Years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <select
                  value={historyTypeFilter}
                  onChange={(e) => setHistoryTypeFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-bold"
                >
                  <option value="ALL">All Leave Types</option>
                  {LEAVE_TYPES.map((t) => (
                    <option key={t.code} value={t.code}>{t.label}</option>
                  ))}
                </select>
                <select
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-bold"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                  <option value="Recommended">Recommended</option>
                  <option value="Disapproved">Disapproved</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-[10px] font-black uppercase text-amber-300 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">Date Filed</th>
                    {historyScope === 'all' && <th className="py-3 px-3">Applicant</th>}
                    <th className="py-3 px-3">Leave Type (CS Form 6)</th>
                    <th className="py-3 px-3">Inclusive Dates &amp; Days</th>
                    <th className="py-3 px-3">Sec. 7 Action / Deduction</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
                  {visibleHistory.map((app) => {
                    const statusStyle = STATUS_BADGE[app.status] || STATUS_BADGE.Pending;
                    const deducts = doesApplicationDeduct(app);
                    return (
                      <tr key={app.id} className="hover:bg-slate-900/60 transition align-top">
                        <td className="py-3 px-3 font-mono whitespace-nowrap">
                          <div className="font-bold text-white">{app.dateOfFiling || '—'}</div>
                          <div className="text-[10px] text-slate-500">₱{formatMoney(app.salary)}</div>
                        </td>
                        {historyScope === 'all' && (
                          <td className="py-3 px-3">
                            <div className="font-black text-white">{app.employeeKey || `${app.lastName}, ${app.firstName}`}</div>
                            <div className="text-[10px] text-slate-400">{app.position}</div>
                          </td>
                        )}
                        <td className="py-3 px-3">
                          <div className="font-black text-amber-200">{app.leaveType}</div>
                          {app.leaveDetailsSpecify && (
                            <div className="text-[10px] text-purple-300 font-semibold">{app.leaveDetailsSpecify}</div>
                          )}
                          <div className="text-[10px] text-slate-400">
                            {app.leaveDetailsType} • Commutation: {app.commutation}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-block bg-slate-800 text-white font-black px-2 py-0.5 rounded text-[11px]">
                            {app.workingDaysApplied} {Number(app.workingDaysApplied) === 1 ? 'Day' : 'Days'}
                          </span>
                          <div className="text-[11px] text-slate-300 mt-1 font-medium">{app.inclusiveDates || '—'}</div>
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <span className={`inline-block text-[10px] font-black px-2 py-0.5 rounded border uppercase ${statusStyle}`}>
                            {app.status}
                          </span>
                          {app.disapprovalReason && (
                            <div className="text-[10px] text-rose-300 font-semibold">Reason: {app.disapprovalReason}</div>
                          )}
                          <div className="text-[10px] text-slate-400 font-mono">
                            {deducts
                              ? `Deducted: ${app.vlLessThisApp || app.slLessThisApp || app.workingDaysApplied}d`
                              : '0d deducted (Not charged)'}
                          </div>
                          {app.approvingOfficerName && (
                            <div className="text-[10px] text-slate-500 truncate max-w-[200px]">
                              Approver: {app.approvingOfficerName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => setPrintableApp(app)}
                            className="bg-blue-600/25 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/40 px-2.5 py-1 rounded text-[10px] font-black transition"
                            title="Open official Civil Service Form No. 6 printout"
                          >
                            🖨️ CS Form 6
                          </button>
                          {canEdit && (
                            <>
                              {app.status !== 'Approved' && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickDecision(app, 'Approved')}
                                  className="bg-emerald-600/25 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 px-2 py-1 rounded text-[10px] font-black transition"
                                  title="Approve application & compute Section 7.A"
                                >
                                  ✅
                                </button>
                              )}
                              {app.status !== 'Disapproved' && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickDecision(app, 'Disapproved')}
                                  className="bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 px-2 py-1 rounded text-[10px] font-black transition"
                                  title="Disapprove (Exigency of Service — 0 deducted)"
                                >
                                  ⛔
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditApplicationModal(app)}
                                className="bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 px-2 py-1 rounded text-[10px] font-bold transition"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteApp(app)}
                                className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 px-2 py-1 rounded text-[10px] font-bold transition"
                              >
                                🗑️
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {visibleHistory.length === 0 && (
                    <tr>
                      <td colSpan={historyScope === 'all' ? 6 : 5} className="py-8 text-center text-xs text-slate-500 italic">
                        No leave filings match the current filter. {canEdit ? 'Click "+ Apply Leave (CS Form 6)" to file a new application.' : ''}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* MODAL 2: EDIT / SET LEAVE CREDITS LEDGER */}
      {showBalanceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-widest">
                  Leave Credits Baseline &amp; Service Credits
                </span>
                <h4 className="text-base font-black text-white">{balForm.employeeName || balForm.employeeKey}</h4>
              </div>
              <button type="button" onClick={() => setShowBalanceModal(false)} className="text-slate-400 hover:text-white font-black">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBalance} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Personnel Leave Framework</label>
                  <select
                    value={balForm.personnelGroup}
                    onChange={(e) => setBalForm({ ...balForm, personnelGroup: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                  >
                    <option value="Non-Teaching">Non-Teaching (VL / SL / FL / SPL)</option>
                    <option value="Teaching">Teaching (PVP / Service Credits / WL)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">As Of Date</label>
                  <input
                    type="date"
                    value={balForm.asOfDate}
                    onChange={(e) => setBalForm({ ...balForm, asOfDate: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-emerald-300">Total VL Earned</label>
                  <input
                    type="number"
                    step="0.001"
                    value={balForm.vlEarned}
                    onChange={(e) => setBalForm({ ...balForm, vlEarned: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-sky-300">Total SL Earned</label>
                  <input
                    type="number"
                    step="0.001"
                    value={balForm.slEarned}
                    onChange={(e) => setBalForm({ ...balForm, slEarned: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-amber-300">Service Credits (VSC)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={balForm.serviceCredits}
                    onChange={(e) => setBalForm({ ...balForm, serviceCredits: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Wellness/yr</label>
                  <input
                    type="number"
                    value={balForm.wellnessQuota}
                    onChange={(e) => setBalForm({ ...balForm, wellnessQuota: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">SPL/yr</label>
                  <input
                    type="number"
                    value={balForm.splQuota}
                    onChange={(e) => setBalForm({ ...balForm, splQuota: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Forced/yr</label>
                  <input
                    type="number"
                    value={balForm.forcedLeaveQuota}
                    onChange={(e) => setBalForm({ ...balForm, forcedLeaveQuota: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Calamity/yr</label>
                  <input
                    type="number"
                    value={balForm.calamityQuota}
                    onChange={(e) => setBalForm({ ...balForm, calamityQuota: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Remarks / Basis</label>
                <input
                  type="text"
                  value={balForm.remarks}
                  onChange={(e) => setBalForm({ ...balForm, remarks: e.target.value })}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  placeholder="e.g. Verified Leave Card Balance + DO 53 VSC"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowBalanceModal(false)} className="bg-slate-800 text-slate-300 px-4 py-2 rounded-xl font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={savingBal} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-5 py-2 rounded-xl">
                  {savingBal ? 'Saving...' : 'Save Leave Ledger 💾'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PRINTABLE OFFICIAL CIVIL SERVICE FORM NO. 6 (REVISED 2020, ANNEX A) */}
      {printableApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl p-6 md:p-8 space-y-4 print:shadow-none print:max-h-none print:rounded-none print:p-4">
            <div className="flex items-center justify-between border-b border-slate-300 pb-3 print:hidden">
              <span className="text-xs font-black uppercase text-slate-700">
                Official Print Preview — Civil Service Form No. 6 (Revised 2020)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-blue-700 hover:bg-blue-600 text-white font-black px-4 py-1.5 rounded-lg text-xs"
                >
                  🖨️ Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPrintableApp(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3 py-1.5 rounded-lg text-xs"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Government Form Body */}
            <div className="border-2 border-slate-900 p-4 text-[11px] leading-snug font-serif space-y-3">
              <div className="flex justify-between text-[10px] font-sans font-bold">
                <span>Civil Service Form No. 6<br />Revised 2020</span>
                <span>ANNEX A</span>
              </div>
              <div className="text-center font-sans">
                <div className="text-[10px]">Republic of the Philippines</div>
                <div className="text-xs font-bold">Department of Education</div>
                <div className="text-xs font-black uppercase">SCHOOLS DIVISION OFFICE OF PANGASINAN II</div>
                <div className="text-[10px]">Canarvacanan, Binalonan, Pangasinan</div>
                <div className="text-sm font-black uppercase tracking-wider mt-2 border-y border-slate-900 py-1 bg-slate-100">
                  APPLICATION FOR LEAVE
                </div>
              </div>

              <div className="grid grid-cols-12 border border-slate-900">
                <div className="col-span-5 p-2 border-r border-b border-slate-900">
                  <div className="text-[9px] font-sans font-bold uppercase">1. OFFICE / DEPARTMENT</div>
                  <div className="font-bold mt-0.5">{printableApp.officeDepartment}</div>
                </div>
                <div className="col-span-7 p-2 border-b border-slate-900">
                  <div className="text-[9px] font-sans font-bold uppercase">2. NAME (Last, First, Middle)</div>
                  <div className="font-black text-xs mt-0.5">
                    {printableApp.lastName}, {printableApp.firstName} {printableApp.middleName}
                  </div>
                </div>
                <div className="col-span-4 p-2 border-r border-slate-900">
                  <div className="text-[9px] font-sans font-bold uppercase">3. DATE OF FILING</div>
                  <div className="font-bold mt-0.5">{printableApp.dateOfFiling}</div>
                </div>
                <div className="col-span-5 p-2 border-r border-slate-900">
                  <div className="text-[9px] font-sans font-bold uppercase">4. POSITION</div>
                  <div className="font-bold mt-0.5">{printableApp.position}</div>
                </div>
                <div className="col-span-3 p-2">
                  <div className="text-[9px] font-sans font-bold uppercase">5. SALARY</div>
                  <div className="font-bold mt-0.5">₱{formatMoney(printableApp.salary)}</div>
                </div>
              </div>

              <div className="text-center font-sans text-[11px] font-black uppercase border border-slate-900 bg-slate-100 py-0.5">
                6. DETAILS OF APPLICATION
              </div>

              <div className="grid grid-cols-12 border border-slate-900">
                <div className="col-span-7 p-2 border-r border-b border-slate-900 space-y-0.5">
                  <div className="text-[9px] font-sans font-bold uppercase mb-1">6.A TYPE OF LEAVE TO BE AVAILED OF</div>
                  {LEAVE_TYPES.filter((t) => t.code !== 'VSC').map((t) => {
                    const selectedMeta = getLeaveTypeMeta(printableApp.leaveType);
                    const checked =
                      selectedMeta.code === t.code ||
                      (t.code === 'OTHERS' && (selectedMeta.code === 'WL' || selectedMeta.code === 'OTHERS'));
                    return (
                      <div key={t.code} className="flex items-start gap-1.5 text-[10px]">
                        <span className="inline-block w-3.5 h-3.5 border border-slate-900 text-center leading-3 font-bold flex-shrink-0">
                          {checked ? '✓' : ''}
                        </span>
                        <span>
                          <strong>{t.label}</strong> ({t.legalBasis})
                          {checked && (selectedMeta.code === 'WL' || selectedMeta.code === 'OTHERS') && (
                            <span className="ml-1 underline font-bold">
                              {printableApp.leaveDetailsSpecify || printableApp.leaveType}
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="col-span-5 p-2 border-b border-slate-900 space-y-1.5 text-[10px]">
                  <div className="text-[9px] font-sans font-bold uppercase">6.B DETAILS OF LEAVE</div>
                  <div><strong>Detail Category:</strong> {printableApp.leaveDetailsType}</div>
                  {printableApp.leaveDetailsSpecify && (
                    <div><strong>Specify:</strong> <span className="underline">{printableApp.leaveDetailsSpecify}</span></div>
                  )}
                </div>

                <div className="col-span-7 p-2 border-r border-slate-900">
                  <div className="text-[9px] font-sans font-bold uppercase">6.C NUMBER OF WORKING DAYS APPLIED FOR</div>
                  <div className="font-black text-xs mt-0.5">{printableApp.workingDaysApplied} DAY(S)</div>
                  <div className="text-[9px] font-sans font-bold uppercase mt-2">INCLUSIVE DATES</div>
                  <div className="font-bold mt-0.5">{printableApp.inclusiveDates}</div>
                </div>
                <div className="col-span-5 p-2">
                  <div className="text-[9px] font-sans font-bold uppercase">6.D COMMUTATION</div>
                  <div className="mt-1 space-y-1 text-[10px]">
                    <div>[{printableApp.commutation === 'Not Requested' ? '✓' : ' '}] Not Requested</div>
                    <div>[{printableApp.commutation === 'Requested' ? '✓' : ' '}] Requested</div>
                  </div>
                  <div className="mt-6 border-t border-slate-900 text-center text-[9px] pt-0.5">
                    (Signature of Applicant)
                  </div>
                </div>
              </div>

              <div className="text-center font-sans text-[11px] font-black uppercase border border-slate-900 bg-slate-100 py-0.5">
                7. DETAILS OF ACTION ON APPLICATION
              </div>

              <div className="grid grid-cols-12 border border-slate-900">
                <div className="col-span-6 p-2 border-r border-b border-slate-900 space-y-1.5">
                  <div className="text-[9px] font-sans font-bold uppercase">
                    7.A CERTIFICATION OF LEAVE CREDITS (As of {printableApp.certAsOfDate || printableApp.dateOfFiling})
                  </div>
                  <table className="w-full border border-slate-900 text-center text-[10px]">
                    <thead>
                      <tr className="border-b border-slate-900 bg-slate-100">
                        <th className="p-1 text-left border-r border-slate-900">Particulars</th>
                        <th className="p-1 border-r border-slate-900">
                          {getLeaveTypeMeta(printableApp.leaveType).code === 'WL' ? 'Wellness / VL' : 'Vacation Leave'}
                        </th>
                        <th className="p-1">Sick Leave / VSC</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-900">
                        <td className="p-1 text-left border-r border-slate-900">Total Earned</td>
                        <td className="p-1 border-r border-slate-900 font-bold">{printableApp.vlTotalEarned}</td>
                        <td className="p-1 font-bold">{printableApp.slTotalEarned}</td>
                      </tr>
                      <tr className="border-b border-slate-900">
                        <td className="p-1 text-left border-r border-slate-900">Less this application</td>
                        <td className="p-1 border-r border-slate-900 font-bold">{printableApp.vlLessThisApp}</td>
                        <td className="p-1 font-bold">{printableApp.slLessThisApp}</td>
                      </tr>
                      <tr>
                        <td className="p-1 text-left border-r border-slate-900 font-bold">Balance</td>
                        <td className="p-1 border-r border-slate-900 font-black">{printableApp.vlBalance}</td>
                        <td className="p-1 font-black">{printableApp.slBalance}</td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="pt-4 text-center">
                    <div className="font-black uppercase underline">{printableApp.certifyingOfficerName || 'Administrative Officer'}</div>
                    <div className="text-[10px]">{printableApp.certifyingOfficerTitle}</div>
                  </div>
                </div>

                <div className="col-span-6 p-2 border-b border-slate-900 space-y-2">
                  <div className="text-[9px] font-sans font-bold uppercase">7.B RECOMMENDATION</div>
                  <div className="text-[10px] space-y-1">
                    <div>[{printableApp.recommendation === 'For approval' ? '✓' : ' '}] For approval</div>
                    <div>
                      [{printableApp.recommendation === 'Disapproval' ? '✓' : ' '}] For disapproval due to:{' '}
                      <span className="underline font-bold">{printableApp.disapprovalReason}</span>
                    </div>
                  </div>
                  <div className="pt-10 text-center">
                    <div className="font-black uppercase underline">{printableApp.recommendingOfficerName || 'Principal III'}</div>
                    <div className="text-[10px]">{printableApp.recommendingOfficerTitle}</div>
                  </div>
                </div>

                <div className="col-span-6 p-2 border-r border-slate-900 text-[10px]">
                  <div className="text-[9px] font-sans font-bold uppercase">7.C APPROVED FOR:</div>
                  <div className="mt-1">{printableApp.approvedDaysWithPay || 0} days with pay</div>
                  <div>{printableApp.approvedDaysWithoutPay || 0} days without pay</div>
                  <div>others: {printableApp.approvedOthersSpecify || '—'}</div>
                </div>
                <div className="col-span-6 p-2 text-[10px]">
                  <div className="text-[9px] font-sans font-bold uppercase">7.D DISAPPROVED DUE TO:</div>
                  <div className="mt-1 font-bold">{printableApp.disapprovalReason || '—'}</div>
                </div>
              </div>

              <div className="pt-6 text-center">
                <div className="font-black uppercase underline text-xs">{printableApp.approvingOfficerName}</div>
                <div className="text-[10px]">{printableApp.approvingOfficerTitle}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
