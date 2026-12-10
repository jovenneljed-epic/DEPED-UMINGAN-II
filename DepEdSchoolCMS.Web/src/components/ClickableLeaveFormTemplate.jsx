import React, { useMemo, useState } from 'react';
import {
  LEAVE_TYPES,
  countWorkingDaysBetween,
  getLeaveTypeMeta
} from '../utils/depedLeaveRules';

const QUICK_REASON_CHIPS = {
  VL: ['Rest & Recreation', 'Personal / Family Matter', 'Within Pangasinan', 'Metro Manila / Official Personal'],
  FL: ['Annual Mandatory Forced Leave Compliance', 'Scheduled Year-End Break'],
  SL: ['Out-Patient Consultation', 'Fever / Viral Recovery', 'Follow-up Checkup', 'Confinement / Hospitalization'],
  WL: ['Mental Health & Wellness Break (DO 002, s. 2026)', 'Physical Rest & Stress Recovery'],
  SPL: ['Birthday / Anniversary Milestone', 'Filial / Parental Obligation', 'Emergency Domestic Affair', 'Funeral / Mourning'],
  CALAMITY: ['Typhoon / Flooding in Declared Calamity Area', 'Earthquake / Home Emergency Recovery'],
  VSC: ['Offset Absence via Approved Service Credits (DO 53)'],
  STUDY: ["Completion of Master's Thesis", 'BAR / Board / Licensure Review'],
  SOLO: ['Solo Parent Child Care & School Activity (RA 8972)'],
  OTHERS: ['WELLNESS LEAVE', 'COVID QUARANTINE', 'Compensatory Time-Off (CTO)', 'Monetization of Leave Credits']
};

const DETAIL_OPTIONS = [
  'Within the Philippines',
  'Abroad',
  'In Hospital',
  'Out Patient',
  "Completion of Master's Degree",
  'BAR/Board Examination Review',
  'Monetization of Leave Credits',
  'Terminal Leave',
  'Others'
];

const toIsoLocal = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const nextWorkdays = (count, offsetDays = 0) => {
  const picked = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + offsetDays);
  let guard = 0;
  while (picked.length < count && guard < 30) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      picked.push(toIsoLocal(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return picked;
};

const formatPickedDatesLabel = (dates = []) => {
  if (!dates.length) return '';
  const sorted = [...new Set(dates)].sort();
  return sorted
    .map((d) =>
      new Date(`${d}T00:00:00`)
        .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        .toUpperCase()
    )
    .join(', ');
};

export default function ClickableLeaveFormTemplate({
  canEdit = false,
  employeeRoster = [],
  activeEmployee = null,
  appForm,
  setAppForm,
  computedSec7,
  autoCalcSec7,
  setAutoCalcSec7,
  savingApp,
  onSelectEmployeeKey,
  onSubmitApplication,
  onResetNew,
  onOpenRequestLogin,
  onBackToHistory
}) {
  const [pickedDates, setPickedDates] = useState([]);
  const [singlePickDate, setSinglePickDate] = useState('');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [excludeWeekends, setExcludeWeekends] = useState(true);
  const [showHeaderOverrides, setShowHeaderOverrides] = useState(false);

  const selectedMeta = getLeaveTypeMeta(appForm.leaveType);
  const prior = computedSec7?.priorSummary;
  const isTeaching = (appForm.personnelGroup || activeEmployee?.personnelGroup) === 'Teaching';

  const selectLeaveTypeOnForm = (leaveMeta) => {
    setAppForm((prev) => {
      let nextDetailsType = 'Within the Philippines';
      let nextSpecify = '';
      if (leaveMeta.code === 'SL') {
        nextDetailsType = 'Out Patient';
        nextSpecify = 'Out-Patient Medical Consultation';
      } else if (leaveMeta.code === 'WL') {
        nextDetailsType = 'Others';
        nextSpecify = 'WELLNESS LEAVE (CSC MC No. 01 / DO No. 002, s. 2026)';
      } else if (leaveMeta.code === 'STUDY') {
        nextDetailsType = "Completion of Master's Degree";
      } else if (leaveMeta.code === 'CALAMITY') {
        nextDetailsType = 'Others';
        nextSpecify = 'Declared Calamity Area (CSC MC No. 2, s. 2012)';
      } else if (leaveMeta.code === 'MCW') {
        nextDetailsType = 'In Hospital';
      } else if (leaveMeta.code === 'VSC') {
        nextDetailsType = 'Others';
        nextSpecify = 'Service Credits Offset (DepEd Order No. 53, s. 2003)';
      }
      return {
        ...prev,
        leaveType: leaveMeta.label,
        leaveDetailsType: nextDetailsType,
        leaveDetailsSpecify: nextSpecify
      };
    });
  };

  const applyQuickDates = (isoList) => {
    const unique = [...new Set(isoList)].sort();
    setPickedDates(unique);
    const label = formatPickedDatesLabel(unique);
    const count = unique.length || 1;
    setAppForm((prev) => ({
      ...prev,
      workingDaysApplied: count,
      inclusiveDates: label,
      approvedDaysWithPay: prev.status === 'Disapproved' ? 0 : count
    }));
  };

  const handleAddSingleDate = (iso) => {
    if (!iso) return;
    if (pickedDates.includes(iso)) {
      applyQuickDates(pickedDates.filter((d) => d !== iso));
    } else {
      applyQuickDates([...pickedDates, iso]);
    }
    setSinglePickDate('');
  };

  const handleApplyRange = () => {
    if (!rangeStart || !rangeEnd) return;
    const days = countWorkingDaysBetween(rangeStart, rangeEnd, excludeWeekends);
    if (days <= 0) return;
    const s = new Date(`${rangeStart}T00:00:00`);
    const e = new Date(`${rangeEnd}T00:00:00`);
    const list = [];
    const cur = new Date(s);
    let guard = 0;
    while (cur <= e && guard < 180) {
      if (!excludeWeekends || (cur.getDay() !== 0 && cur.getDay() !== 6)) {
        list.push(toIsoLocal(cur));
      }
      cur.setDate(cur.getDate() + 1);
      guard += 1;
    }
    setPickedDates(list);
    const fmt = (dStr) =>
      new Date(`${dStr}T00:00:00`)
        .toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
        .toUpperCase();
    const label = rangeStart === rangeEnd ? fmt(rangeStart) : `${fmt(rangeStart)} - ${fmt(rangeEnd)}`;
    setAppForm((prev) => ({
      ...prev,
      workingDaysApplied: days,
      inclusiveDates: label,
      approvedDaysWithPay: prev.status === 'Disapproved' ? 0 : days
    }));
  };

  // Monitor tiles: clicking any card selects that leave type on the CS Form No. 6 below
  const monitorTiles = useMemo(() => {
    if (!prior) return [];
    const days = Number(appForm.workingDaysApplied || 0);
    const willDeduct = appForm.status !== 'Disapproved' && appForm.recommendation !== 'Disapproval';

    if (isTeaching) {
      return [
        {
          code: 'VSC',
          title: 'Service Credits (VSC)',
          sub: 'DepEd Order No. 53, s. 2003',
          current: prior.vscRemaining,
          after:
            willDeduct && (selectedMeta.code === 'VSC' || selectedMeta.code === 'SL')
              ? Math.max(0, Number((prior.vscRemaining - days).toFixed(2)))
              : null,
          active: selectedMeta.code === 'VSC' || selectedMeta.code === 'SL',
          accent: 'border-emerald-500/40 text-emerald-300'
        },
        {
          code: 'WL',
          title: `Wellness Leave (${prior.year})`,
          sub: 'CSC MC 01 / DO 002, s. 2026',
          current: `${prior.wlRemainingYear}/${prior.wlQuota}`,
          after:
            willDeduct && selectedMeta.code === 'WL'
              ? `${Math.max(0, Number((prior.wlRemainingYear - days).toFixed(2)))}/${prior.wlQuota}`
              : null,
          active: selectedMeta.code === 'WL',
          accent: 'border-purple-500/40 text-purple-300'
        },
        {
          code: 'CALAMITY',
          title: `Calamity Leave (${prior.year})`,
          sub: 'CSC MC No. 2, s. 2012',
          current: `${prior.calamityRemainingYear}/${prior.calamityQuota}`,
          after:
            willDeduct && selectedMeta.code === 'CALAMITY'
              ? `${Math.max(0, Number((prior.calamityRemainingYear - days).toFixed(2)))}/${prior.calamityQuota}`
              : null,
          active: selectedMeta.code === 'CALAMITY',
          accent: 'border-rose-500/40 text-rose-300'
        },
        {
          code: 'SOLO',
          title: `Solo Parent (${prior.year})`,
          sub: 'R.A. No. 8972 (7d/yr)',
          current: `${prior.soloRemainingYear}/7`,
          after:
            willDeduct && selectedMeta.code === 'SOLO'
              ? `${Math.max(0, Number((prior.soloRemainingYear - days).toFixed(2)))}/7`
              : null,
          active: selectedMeta.code === 'SOLO',
          accent: 'border-sky-500/40 text-sky-300'
        }
      ];
    }

    return [
      {
        code: 'VL',
        title: 'Vacation Leave (VL)',
        sub: '1.25d/mo • Sec. 51 EO 292',
        current: prior.vlRemaining,
        after:
          willDeduct && (selectedMeta.code === 'VL' || selectedMeta.code === 'FL')
            ? Math.max(0, Number((prior.vlRemaining - days).toFixed(3)))
            : null,
        active: selectedMeta.code === 'VL',
        accent: 'border-emerald-500/40 text-emerald-300'
      },
      {
        code: 'SL',
        title: 'Sick Leave (SL)',
        sub: '1.25d/mo • Sec. 43 EO 292',
        current: prior.slRemaining,
        after:
          willDeduct && selectedMeta.code === 'SL'
            ? Math.max(0, Number((prior.slRemaining - days).toFixed(3)))
            : null,
        active: selectedMeta.code === 'SL',
        accent: 'border-sky-500/40 text-sky-300'
      },
      {
        code: 'FL',
        title: `Forced Leave (${prior.year})`,
        sub: '5d annual from VL • Sec. 25',
        current: `${prior.flRemainingYear}/${prior.flQuota}`,
        after:
          willDeduct && selectedMeta.code === 'FL'
            ? `${Math.max(0, Number((prior.flRemainingYear - days).toFixed(2)))}/${prior.flQuota}`
            : null,
        active: selectedMeta.code === 'FL',
        accent: 'border-amber-500/40 text-amber-300'
      },
      {
        code: 'SPL',
        title: `Special Privilege (${prior.year})`,
        sub: '3d/yr • Sec. 21 EO 292',
        current: `${prior.splRemainingYear}/${prior.splQuota}`,
        after:
          willDeduct && selectedMeta.code === 'SPL'
            ? `${Math.max(0, Number((prior.splRemainingYear - days).toFixed(2)))}/${prior.splQuota}`
            : null,
        active: selectedMeta.code === 'SPL',
        accent: 'border-indigo-500/40 text-indigo-300'
      },
      {
        code: 'WL',
        title: `Wellness Leave (${prior.year})`,
        sub: '5d/yr • DO No. 002, s. 2026',
        current: `${prior.wlRemainingYear}/${prior.wlQuota}`,
        after:
          willDeduct && selectedMeta.code === 'WL'
            ? `${Math.max(0, Number((prior.wlRemainingYear - days).toFixed(2)))}/${prior.wlQuota}`
            : null,
        active: selectedMeta.code === 'WL',
        accent: 'border-purple-500/40 text-purple-300'
      },
      {
        code: 'CALAMITY',
        title: `Calamity Leave (${prior.year})`,
        sub: '5d/yr • CSC MC 2, s. 2012',
        current: `${prior.calamityRemainingYear}/${prior.calamityQuota}`,
        after:
          willDeduct && selectedMeta.code === 'CALAMITY'
            ? `${Math.max(0, Number((prior.calamityRemainingYear - days).toFixed(2)))}/${prior.calamityQuota}`
            : null,
        active: selectedMeta.code === 'CALAMITY',
        accent: 'border-rose-500/40 text-rose-300'
      }
    ];
  }, [prior, appForm.workingDaysApplied, appForm.status, appForm.recommendation, isTeaching, selectedMeta.code]);

  const reasonChips = QUICK_REASON_CHIPS[selectedMeta.code] || QUICK_REASON_CHIPS.OTHERS;

  return (
    <form onSubmit={onSubmitApplication} className="space-y-5 print:space-y-2">
      {/* STEP 1 BAR: ZERO-TYPING STAFF SELECTOR & LIVE CREDIT MONITOR */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
              1-Click Automated Filing &amp; Credit Monitor
            </span>
            <h4 className="text-sm font-black text-white">
              Select Staff Account &rarr; Click Leave Checkboxes Below &rarr; Submit or Print CS Form No. 6
            </h4>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={appForm.employeeKey}
              onChange={(e) => {
                if (onSelectEmployeeKey) onSelectEmployeeKey(e.target.value);
              }}
              className="bg-slate-950 border border-amber-400/50 rounded-xl px-3 py-2 text-xs text-white font-black min-w-[260px]"
            >
              <option value="">-- Choose Personnel (Auto-Fills Form) --</option>
              {employeeRoster.map((emp) => (
                <option key={emp.normKey} value={emp.employeeKey}>
                  {emp.displayName} — {emp.position || 'Staff'} ({emp.personnelGroup})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowHeaderOverrides((v) => !v)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold px-3 py-2 rounded-xl text-[11px]"
            >
              {showHeaderOverrides ? 'Hide Manual Edits' : '✏️ Edit Header / Signatories'}
            </button>
          </div>
        </div>

        {/* Clickable Live Leave Credit Monitor Cards */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="font-bold uppercase tracking-wider text-emerald-300">
              📊 Live Leave Credits Monitor (Click any card to select that leave on CS Form No. 6)
            </span>
            <span>
              {isTeaching ? 'Classroom Teaching (PVP / VSC)' : 'Non-Teaching / Admin (1.25 VL & SL / mo)'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {monitorTiles.map((tile) => (
              <button
                key={tile.code}
                type="button"
                onClick={() => {
                  const found = LEAVE_TYPES.find((t) => t.code === tile.code);
                  if (found) selectLeaveTypeOnForm(found);
                }}
                className={`text-left p-3 rounded-xl border transition bg-slate-950/85 hover:bg-slate-900 ${
                  tile.active
                    ? 'ring-2 ring-amber-400 border-amber-400 bg-amber-400/10'
                    : tile.accent
                }`}
              >
                <div className="text-[10px] font-black uppercase text-slate-300 truncate">{tile.title}</div>
                <div className={`text-lg font-black font-mono mt-0.5 ${tile.accent.split(' ')[1]}`}>
                  {tile.current}d
                  {tile.after !== null && (
                    <span className="text-xs text-amber-300 ml-1.5">&rarr; {tile.after}d</span>
                  )}
                </div>
                <div className="text-[9px] text-slate-400 truncate">{tile.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Quick 1-Click Date Presets + Multi-Date Tag Builder */}
        <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase text-sky-300">
              📅 Quick Inclusive Dates Builder (No Typing Required)
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyQuickDates(nextWorkdays(1, 0))}
                className="bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg text-[10px] font-bold transition"
              >
                Today (1d)
              </button>
              <button
                type="button"
                onClick={() => applyQuickDates(nextWorkdays(1, 1))}
                className="bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg text-[10px] font-bold transition"
              >
                Next Workday (1d)
              </button>
              <button
                type="button"
                onClick={() => applyQuickDates(nextWorkdays(2, 1))}
                className="bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg text-[10px] font-bold transition"
              >
                Next 2 Workdays
              </button>
              <button
                type="button"
                onClick={() => applyQuickDates(nextWorkdays(3, 1))}
                className="bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg text-[10px] font-bold transition"
              >
                Next 3 Workdays
              </button>
              <button
                type="button"
                onClick={() => applyQuickDates(nextWorkdays(5, 1))}
                className="bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg text-[10px] font-bold transition"
              >
                5 Workdays (FL/WL)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end text-xs">
            <div className="md:col-span-3">
              <label className="text-[10px] text-slate-400">Pick Staggered Date (Click to Add)</label>
              <div className="flex gap-1 mt-0.5">
                <input
                  type="date"
                  value={singlePickDate}
                  onChange={(e) => handleAddSingleDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-[11px]"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] text-slate-400">Or Range From</label>
              <input
                type="date"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-[11px]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-[10px] text-slate-400">To Date</label>
              <input
                type="date"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-[11px]"
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleApplyRange}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-1.5 px-2.5 rounded-lg text-[11px]"
              >
                Apply Range
              </button>
            </div>
            <div className="md:col-span-3 flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeWeekends}
                  onChange={(e) => setExcludeWeekends(e.target.checked)}
                />
                Exclude Weekends
              </label>
              {pickedDates.length > 0 && (
                <button
                  type="button"
                  onClick={() => applyQuickDates([])}
                  className="text-[10px] text-rose-300 hover:text-rose-200 font-bold"
                >
                  Clear Dates
                </button>
              )}
            </div>
          </div>

          {pickedDates.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {pickedDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAddSingleDate(d)}
                  className="bg-blue-600/25 border border-blue-400/40 text-blue-200 px-2 py-0.5 rounded-full text-[10px] font-bold hover:bg-rose-600/30 hover:border-rose-400"
                  title="Click to remove date"
                >
                  {d} ✕
                </button>
              ))}
            </div>
          )}

          {/* Quick Reason Chips for 6.B */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
            <span className="text-[10px] font-bold text-slate-400 mr-1">6.B Quick Details:</span>
            {reasonChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setAppForm((prev) => ({ ...prev, leaveDetailsSpecify: chip }))}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                  appForm.leaveDetailsSpecify === chip
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Live Compliance Feedback */}
        {(computedSec7?.compliance?.warnings?.length > 0 || computedSec7?.compliance?.infos?.length > 0) && (
          <div className="space-y-1.5">
            {computedSec7.compliance.warnings.map((w, idx) => (
              <div key={idx} className="bg-rose-950/70 border border-rose-500/40 text-rose-200 px-3 py-1.5 rounded-lg text-[11px] font-bold">
                ⚠️ {w}
              </div>
            ))}
            {computedSec7.compliance.infos.map((inf, idx) => (
              <div key={idx} className="bg-sky-950/70 border border-sky-500/40 text-sky-200 px-3 py-1.5 rounded-lg text-[11px]">
                ℹ️ {inf}
              </div>
            ))}
          </div>
        )}

        {/* Optional Manual Overrides Drawer */}
        {showHeaderOverrides && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800 text-xs">
            <div>
              <label className="text-[10px] text-slate-400 font-bold">Office / Department</label>
              <input
                type="text"
                value={appForm.officeDepartment}
                onChange={(e) => setAppForm({ ...appForm, officeDepartment: e.target.value })}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold">Position</label>
              <input
                type="text"
                value={appForm.position}
                onChange={(e) => setAppForm({ ...appForm, position: e.target.value })}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold">Monthly Salary (₱)</label>
              <input
                type="number"
                value={appForm.salary}
                onChange={(e) => setAppForm({ ...appForm, salary: e.target.value })}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold">Certifying AO (7.A)</label>
              <input
                type="text"
                value={appForm.certifyingOfficerName}
                onChange={(e) => setAppForm({ ...appForm, certifyingOfficerName: e.target.value })}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold">Recommending Principal/TIC (7.B)</label>
              <input
                type="text"
                value={appForm.recommendingOfficerName}
                onChange={(e) => setAppForm({ ...appForm, recommendingOfficerName: e.target.value })}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold">Approving Official (7.C)</label>
              <input
                type="text"
                value={appForm.approvingOfficerName}
                onChange={(e) => setAppForm({ ...appForm, approvingOfficerName: e.target.value })}
                className="w-full mt-0.5 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
            </div>
          </div>
        )}
      </div>

      {/* OFFICIAL INTERACTIVE CLICKABLE CS FORM NO. 6 (REVISED 2020, ANNEX A) PAPER TEMPLATE */}
      <div className="bg-white text-slate-900 rounded-2xl p-4 sm:p-6 md:p-8 shadow-2xl border border-slate-300 print:shadow-none print:border-0 print:rounded-none print:p-2">
        <div className="border-2 border-slate-900 p-3 sm:p-4 text-[11px] leading-snug font-serif space-y-2.5">
          <div className="flex justify-between text-[10px] font-sans font-bold">
            <span>
              Civil Service Form No. 6
              <br />
              Revised 2020
            </span>
            <span>ANNEX A</span>
          </div>

          <div className="text-center font-sans">
            <div className="text-[10px]">Republic of the Philippines</div>
            <div className="text-xs font-bold">Department of Education</div>
            <div className="text-xs font-black uppercase">SCHOOLS DIVISION OFFICE OF PANGASINAN II</div>
            <div className="text-[10px]">Canarvacanan, Binalonan, Pangasinan</div>
            <div className="text-sm font-black uppercase tracking-wider mt-1.5 border-y border-slate-900 py-1 bg-slate-100">
              APPLICATION FOR LEAVE
            </div>
          </div>

          {/* 1 - 5 Header Auto-Populated */}
          <div className="grid grid-cols-12 border border-slate-900 font-sans">
            <div className="col-span-12 md:col-span-5 p-2 border-b md:border-r border-slate-900">
              <div className="text-[9px] font-bold uppercase text-slate-600">1. OFFICE / DEPARTMENT (Auto-Filled)</div>
              <div className="font-bold text-xs text-slate-950 mt-0.5">{appForm.officeDepartment || '—'}</div>
            </div>
            <div className="col-span-12 md:col-span-7 p-2 border-b border-slate-900">
              <div className="text-[9px] font-bold uppercase text-slate-600">2. NAME (Last, First, Middle — Auto-Filled)</div>
              <div className="font-black text-xs text-blue-950 mt-0.5">
                {appForm.lastName || 'SELECT STAFF'}, {appForm.firstName || ''} {appForm.middleName || ''}
              </div>
            </div>
            <div className="col-span-6 md:col-span-4 p-2 border-r border-slate-900">
              <div className="text-[9px] font-bold uppercase text-slate-600">3. DATE OF FILING</div>
              <input
                type="date"
                value={appForm.dateOfFiling}
                onChange={(e) => setAppForm({ ...appForm, dateOfFiling: e.target.value })}
                className="font-bold text-xs bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 mt-0.5 print:border-0 print:bg-transparent print:p-0"
              />
            </div>
            <div className="col-span-6 md:col-span-5 p-2 md:border-r border-slate-900">
              <div className="text-[9px] font-bold uppercase text-slate-600">4. POSITION</div>
              <div className="font-bold text-xs mt-0.5">{appForm.position || '—'}</div>
            </div>
            <div className="col-span-12 md:col-span-3 p-2 border-t md:border-t-0 border-slate-900">
              <div className="text-[9px] font-bold uppercase text-slate-600">5. SALARY</div>
              <div className="font-bold text-xs mt-0.5">
                {appForm.salary ? `₱${Number(appForm.salary).toLocaleString('en-US')}` : '—'}
              </div>
            </div>
          </div>

          <div className="text-center font-sans text-[11px] font-black uppercase border border-slate-900 bg-slate-100 py-0.5">
            6. DETAILS OF APPLICATION (CLICK TO SELECT — NO MANUAL TYPING)
          </div>

          <div className="grid grid-cols-12 border border-slate-900">
            {/* 6.A Clickable Checkboxes */}
            <div className="col-span-12 md:col-span-7 p-2 border-b md:border-r border-slate-900 space-y-1">
              <div className="text-[9px] font-sans font-bold uppercase mb-1 text-slate-700">
                6.A TYPE OF LEAVE TO BE AVAILED OF (Click any box below)
              </div>
              {LEAVE_TYPES.map((t) => {
                const isChecked = selectedMeta.code === t.code;
                return (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => selectLeaveTypeOnForm(t)}
                    className={`w-full text-left flex items-start gap-2 px-1.5 py-1 rounded transition text-[10.5px] ${
                      isChecked
                        ? 'bg-blue-100 border border-blue-600 text-blue-950 font-bold print:bg-transparent print:border-0'
                        : 'hover:bg-slate-100 border border-transparent text-slate-800 print:border-0'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-4 h-4 border text-[11px] font-black flex-shrink-0 mt-0.5 ${
                        isChecked ? 'border-blue-700 bg-blue-700 text-white print:bg-white print:text-black print:border-black' : 'border-slate-800 bg-white'
                      }`}
                    >
                      {isChecked ? '✓' : ''}
                    </span>
                    <span>
                      <strong>{t.label}</strong>{' '}
                      <span className="text-[9.5px] text-slate-600">({t.legalBasis})</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 6.B Clickable Details */}
            <div className="col-span-12 md:col-span-5 p-2.5 border-b border-slate-900 space-y-2 text-[10.5px]">
              <div className="text-[9px] font-sans font-bold uppercase text-slate-700">
                6.B DETAILS OF LEAVE (Click to check)
              </div>
              <div className="space-y-1">
                {DETAIL_OPTIONS.map((opt) => {
                  const isSel = appForm.leaveDetailsType === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAppForm((prev) => ({ ...prev, leaveDetailsType: opt }))}
                      className={`w-full text-left flex items-center gap-1.5 px-1.5 py-0.5 rounded transition ${
                        isSel ? 'bg-blue-50 font-bold text-blue-950 print:bg-transparent' : 'hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-3.5 h-3.5 border text-[10px] font-black flex-shrink-0 ${
                          isSel ? 'border-blue-700 bg-blue-700 text-white print:bg-white print:text-black print:border-black' : 'border-slate-700 bg-white'
                        }`}
                      >
                        {isSel ? '✓' : ''}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1">
                <div className="text-[9px] font-sans font-bold uppercase text-slate-600">Specify (Optional / Quick Chip Above):</div>
                <input
                  type="text"
                  placeholder="Optional details or click a Quick Detail chip above..."
                  value={appForm.leaveDetailsSpecify}
                  onChange={(e) => setAppForm({ ...appForm, leaveDetailsSpecify: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border-b border-slate-700 px-1.5 py-1 text-[10.5px] font-bold text-slate-950 print:bg-transparent"
                />
              </div>
            </div>

            {/* 6.C Working Days & Inclusive Dates */}
            <div className="col-span-12 md:col-span-7 p-2.5 border-b md:border-b-0 md:border-r border-slate-900 space-y-2">
              <div className="text-[9px] font-sans font-bold uppercase text-slate-700">
                6.C NUMBER OF WORKING DAYS APPLIED FOR
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={appForm.workingDaysApplied}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAppForm((prev) => ({
                      ...prev,
                      workingDaysApplied: v,
                      approvedDaysWithPay: prev.status === 'Disapproved' ? 0 : v
                    }));
                  }}
                  className="w-20 bg-slate-50 border border-slate-400 rounded px-2 py-1 font-sans font-black text-xs text-slate-950 print:border-0 print:bg-transparent print:p-0 print:w-10"
                />
                <span className="font-sans font-black text-xs">DAY(S)</span>
              </div>
              <div className="text-[9px] font-sans font-bold uppercase text-slate-700 pt-1">
                INCLUSIVE DATES
              </div>
              <input
                type="text"
                required
                placeholder="Click Today / Range / Calendar Date above or enter dates..."
                value={appForm.inclusiveDates}
                onChange={(e) => setAppForm({ ...appForm, inclusiveDates: e.target.value })}
                className="w-full bg-slate-50 border-b border-slate-700 px-1.5 py-1 font-sans font-bold text-xs text-slate-950 print:bg-transparent"
              />
            </div>

            {/* 6.D Clickable Commutation */}
            <div className="col-span-12 md:col-span-5 p-2.5">
              <div className="text-[9px] font-sans font-bold uppercase text-slate-700">6.D COMMUTATION (Click to select)</div>
              <div className="mt-1.5 space-y-1 text-[10.5px]">
                {['Not Requested', 'Requested'].map((opt) => {
                  const isSel = appForm.commutation === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAppForm({ ...appForm, commutation: opt })}
                      className={`w-full text-left flex items-center gap-2 px-1.5 py-0.5 rounded ${
                        isSel ? 'bg-blue-50 font-bold text-blue-950 print:bg-transparent' : 'hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-3.5 h-3.5 border text-[10px] font-black ${
                          isSel ? 'border-blue-700 bg-blue-700 text-white print:bg-white print:text-black print:border-black' : 'border-slate-700 bg-white'
                        }`}
                      >
                        {isSel ? '✓' : ''}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 border-t border-slate-900 text-center text-[9px] pt-0.5">
                {appForm.firstName ? `${appForm.firstName} ${appForm.lastName}` : '(Signature of Applicant)'}
              </div>
            </div>
          </div>

          <div className="text-center font-sans text-[11px] font-black uppercase border border-slate-900 bg-slate-100 py-0.5 flex items-center justify-between px-2">
            <span>7. DETAILS OF ACTION ON APPLICATION</span>
            <label className="flex items-center gap-1 text-[9.5px] font-bold text-blue-900 cursor-pointer print:hidden">
              <input
                type="checkbox"
                checked={autoCalcSec7}
                onChange={(e) => setAutoCalcSec7(e.target.checked)}
              />
              Auto-Calculate Credits Live
            </label>
          </div>

          <div className="grid grid-cols-12 border border-slate-900">
            {/* 7.A Auto-Calculated Live Table */}
            <div className="col-span-12 md:col-span-6 p-2.5 border-b md:border-r border-slate-900 space-y-1.5">
              <div className="text-[9px] font-sans font-bold uppercase">
                7.A CERTIFICATION OF LEAVE CREDITS (As of {appForm.dateOfFiling || '—'})
              </div>
              <table className="w-full border border-slate-900 text-center text-[10px] font-sans">
                <thead>
                  <tr className="border-b border-slate-900 bg-slate-100">
                    <th className="p-1 text-left border-r border-slate-900">Particulars</th>
                    <th className="p-1 border-r border-slate-900">
                      {selectedMeta.code === 'WL'
                        ? 'Wellness Leave'
                        : selectedMeta.code === 'SPL'
                          ? 'SPL (3d)'
                          : 'Vacation Leave'}
                    </th>
                    <th className="p-1">{isTeaching ? 'Service Credits (VSC)' : 'Sick Leave'}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-900">
                    <td className="p-1 text-left border-r border-slate-900">Total Earned</td>
                    <td className="p-1 border-r border-slate-900 font-bold">
                      {autoCalcSec7 ? computedSec7?.vlEarnedBefore : appForm.vlTotalEarned}
                    </td>
                    <td className="p-1 font-bold">
                      {autoCalcSec7 ? computedSec7?.slEarnedBefore : appForm.slTotalEarned}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-900">
                    <td className="p-1 text-left border-r border-slate-900">Less this application</td>
                    <td className="p-1 border-r border-slate-900 font-bold text-amber-800 print:text-black">
                      {autoCalcSec7 ? computedSec7?.vlLess : appForm.vlLessThisApp}
                    </td>
                    <td className="p-1 font-bold text-amber-800 print:text-black">
                      {autoCalcSec7 ? computedSec7?.slLess : appForm.slLessThisApp}
                    </td>
                  </tr>
                  <tr className="bg-emerald-50/70 print:bg-transparent">
                    <td className="p-1 text-left border-r border-slate-900 font-bold">Balance</td>
                    <td className="p-1 border-r border-slate-900 font-black">
                      {autoCalcSec7 ? computedSec7?.vlAfter : appForm.vlBalance}
                    </td>
                    <td className="p-1 font-black">
                      {autoCalcSec7 ? computedSec7?.slAfter : appForm.slBalance}
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="pt-4 text-center">
                <div className="font-black uppercase underline">{appForm.certifyingOfficerName}</div>
                <div className="text-[10px]">{appForm.certifyingOfficerTitle}</div>
              </div>
            </div>

            {/* 7.B Clickable Recommendation */}
            <div className="col-span-12 md:col-span-6 p-2.5 border-b border-slate-900 space-y-2">
              <div className="text-[9px] font-sans font-bold uppercase">7.B RECOMMENDATION (Click Action)</div>
              <div className="text-[10.5px] space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    setAppForm((prev) => ({
                      ...prev,
                      recommendation: 'For approval',
                      status: prev.status === 'Disapproved' ? 'Pending' : prev.status,
                      disapprovalReason: '',
                      approvedDaysWithPay: prev.workingDaysApplied
                    }))
                  }
                  className="flex items-center gap-2 hover:bg-slate-100 px-1 py-0.5 rounded w-full text-left"
                >
                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-slate-800 text-[10px] font-black">
                    {appForm.recommendation === 'For approval' ? '✓' : ''}
                  </span>
                  <span>For approval</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAppForm((prev) => ({
                      ...prev,
                      recommendation: 'Disapproval',
                      status: 'Disapproved',
                      disapprovalReason: prev.disapprovalReason || 'Exigency of Service',
                      approvedDaysWithPay: 0
                    }))
                  }
                  className="flex items-center gap-2 hover:bg-slate-100 px-1 py-0.5 rounded w-full text-left"
                >
                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-slate-800 text-[10px] font-black">
                    {appForm.recommendation === 'Disapproval' ? '✓' : ''}
                  </span>
                  <span>For disapproval due to: {appForm.disapprovalReason || 'Exigency of Service'}</span>
                </button>
              </div>
              <div className="pt-6 text-center">
                <div className="font-black uppercase underline">{appForm.recommendingOfficerName}</div>
                <div className="text-[10px]">{appForm.recommendingOfficerTitle}</div>
              </div>
            </div>

            <div className="col-span-12 md:col-span-6 p-2.5 border-b md:border-b-0 md:border-r border-slate-900 text-[10px]">
              <div className="text-[9px] font-sans font-bold uppercase">7.C APPROVED FOR:</div>
              <div className="mt-1 font-sans">
                {appForm.status === 'Disapproved' ? 0 : appForm.approvedDaysWithPay || appForm.workingDaysApplied || 0} days with pay
              </div>
              <div>{appForm.approvedDaysWithoutPay || 0} days without pay</div>
              <div>others: {appForm.approvedOthersSpecify || '—'}</div>
            </div>

            <div className="col-span-12 md:col-span-6 p-2.5 text-[10px]">
              <div className="text-[9px] font-sans font-bold uppercase">7.D DISAPPROVED DUE TO:</div>
              <input
                type="text"
                placeholder="(Optional reason if disapproved)"
                value={appForm.disapprovalReason}
                onChange={(e) => setAppForm({ ...appForm, disapprovalReason: e.target.value })}
                className="w-full mt-1 bg-slate-50 border-b border-slate-400 px-1 py-0.5 text-[10px] font-bold print:border-0 print:bg-transparent"
              />
            </div>
          </div>

          <div className="pt-5 text-center">
            <div className="font-black uppercase underline text-xs">{appForm.approvingOfficerName}</div>
            <div className="text-[10px]">{appForm.approvingOfficerTitle}</div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-bold">Filing Status:</span>
          {['Pending', 'Recommended', 'Approved', 'Disapproved'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() =>
                setAppForm((prev) => ({
                  ...prev,
                  status: st,
                  recommendation: st === 'Disapproved' ? 'Disapproval' : 'For approval',
                  disapprovalReason: st === 'Disapproved' ? prev.disapprovalReason || 'Exigency of Service' : '',
                  approvedDaysWithPay: st === 'Disapproved' ? 0 : prev.workingDaysApplied
                }))
              }
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition ${
                appForm.status === st
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToHistory}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-3.5 py-2 rounded-xl text-xs"
          >
            📋 View History
          </button>
          <button
            type="button"
            onClick={onResetNew}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-3.5 py-2 rounded-xl text-xs"
          >
            🔄 Reset Form
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-blue-600 hover:bg-blue-500 text-white font-black px-4 py-2 rounded-xl text-xs"
          >
            🖨️ Print / Save PDF
          </button>
          {canEdit ? (
            <button
              type="submit"
              disabled={savingApp}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-5 py-2 rounded-xl text-xs uppercase shadow-lg shadow-emerald-500/20 disabled:opacity-50"
            >
              {savingApp ? 'Submitting...' : appForm.id ? '💾 Save Updates' : '✅ Submit CS Form No. 6'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRequestLogin}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5 py-2 rounded-xl text-xs uppercase"
            >
              🔑 Sign In to Submit
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
