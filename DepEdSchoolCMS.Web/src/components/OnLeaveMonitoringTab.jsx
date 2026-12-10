import React, { useMemo, useState } from 'react';
import {
  getLeaveMonitorStatus,
  getLeaveTypeMeta
} from '../utils/depedLeaveRules';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const getLocalTodayIso = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDaysIso = (isoStr, deltaDays) => {
  if (!isoStr) return '';
  const dt = new Date(`${isoStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + deltaDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const csvEscape = (v) => {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const STATE_BADGE_MAP = {
  'on-leave': {
    label: 'ON LEAVE',
    icon: '🔴',
    cls: 'bg-rose-500/20 text-rose-200 border-rose-500/50'
  },
  'pending-today': {
    label: 'PENDING TODAY',
    icon: '⏳',
    cls: 'bg-amber-500/20 text-amber-200 border-amber-500/50'
  },
  scheduled: {
    label: 'UPCOMING / APPROVED',
    icon: '🟠',
    cls: 'bg-orange-500/20 text-orange-200 border-orange-500/50'
  },
  'pending-upcoming': {
    label: 'PENDING SCHED',
    icon: '🟡',
    cls: 'bg-yellow-500/20 text-yellow-200 border-yellow-500/50'
  },
  completed: {
    label: 'COMPLETED',
    icon: '✅',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
  },
  disapproved: {
    label: 'DISAPPROVED / CANCELLED',
    icon: '⛔',
    cls: 'bg-slate-800 text-slate-300 border-slate-600'
  },
  unparsed: {
    label: 'CUSTOM SCHEDULE',
    icon: '📄',
    cls: 'bg-slate-800 text-slate-300 border-slate-700'
  }
};

export default function OnLeaveMonitoringTab({
  schoolName = 'School',
  canEdit = false,
  employeeRoster = [],
  personnelList = [],
  leaveApplicationsList = [],
  onPrintForm,
  onQuickDecision,
  onInspectEmployee,
  onOpenNewLeaveForm,
  showToast
}) {
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [monitorDate, setMonitorDate] = useState(todayIso);
  const [calendarYm, setCalendarYm] = useState(todayIso.slice(0, 7));
  const [windowFilter, setWindowFilter] = useState('active_upcoming'); // 'today' | 'active_upcoming' | 'next7' | 'month' | 'all'
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [approvalFilter, setApprovalFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick lookup of employee group & position from roster/personnel
  const rosterByNormKey = useMemo(() => {
    const map = new Map();
    (employeeRoster || []).forEach((e) => {
      map.set(e.normKey, e);
    });
    return map;
  }, [employeeRoster]);

  // Enrich all leave applications with parsed dates + monitor status against `monitorDate`
  const monitoredApps = useMemo(() => {
    return (leaveApplicationsList || [])
      .map((app) => {
        const nameKey = String(app.employeeKey || `${app.lastName || ''}, ${app.firstName || ''}`)
          .toUpperCase()
          .replace(/\s+/g, ' ')
          .trim();
        const rosterMatch =
          rosterByNormKey.get(nameKey) ||
          (employeeRoster || []).find((e) =>
            String(e.displayName || '').toUpperCase().includes(String(app.lastName || '___').toUpperCase())
          );

        const group = rosterMatch?.personnelGroup || app.personnelGroup || 'Non-Teaching';
        const position = rosterMatch?.position || app.position || 'School Personnel';
        const mon = getLeaveMonitorStatus(app, monitorDate);
        const meta = getLeaveTypeMeta(app.leaveType);

        return {
          ...app,
          resolvedGroup: group,
          resolvedPosition: position,
          resolvedEmployeeKey: app.employeeKey || rosterMatch?.employeeKey || nameKey,
          leaveMeta: meta,
          monitor: mon
        };
      })
      .sort((a, b) => {
        // Priority: on-leave today -> pending-today -> scheduled -> pending-upcoming -> disapproved -> completed
        const rank = {
          'on-leave': 0,
          'pending-today': 1,
          scheduled: 2,
          'pending-upcoming': 3,
          disapproved: 4,
          unparsed: 5,
          completed: 6
        };
        const ra = rank[a.monitor.state] ?? 9;
        const rb = rank[b.monitor.state] ?? 9;
        if (ra !== rb) return ra - rb;
        return String(a.monitor.startDate || a.dateOfFiling || '').localeCompare(
          String(b.monitor.startDate || b.dateOfFiling || '')
        );
      });
  }, [leaveApplicationsList, rosterByNormKey, employeeRoster, monitorDate]);

  // Build map of YYYY-MM-DD -> array of active (non-disapproved) apps covering that date
  const dateOccupancyMap = useMemo(() => {
    const map = new Map();
    monitoredApps.forEach((item) => {
      if (item.monitor.isCancelledOrDisapproved) return;
      item.monitor.dates.forEach((iso) => {
        if (!map.has(iso)) map.set(iso, []);
        map.get(iso).push(item);
      });
    });
    return map;
  }, [monitoredApps]);

  // Next active/scheduled leave date on or after monitorDate (for 1-click "Jump to Next Scheduled Leave")
  const nextScheduledIso = useMemo(() => {
    const candidates = [];
    monitoredApps.forEach((item) => {
      if (item.monitor.isCancelledOrDisapproved) return;
      item.monitor.dates.forEach((d) => {
        if (d >= todayIso) candidates.push(d);
      });
    });
    candidates.sort();
    return candidates[0] || '';
  }, [monitoredApps, todayIso]);

  // Live KPI metrics against selected `monitorDate`
  const kpis = useMemo(() => {
    const activeOnDate = monitoredApps.filter(
      (item) => !item.monitor.isCancelledOrDisapproved && item.monitor.isOnDate
    );
    const approvedOnDate = activeOnDate.filter((item) => !item.monitor.isPending);
    const upcomingScheduled = monitoredApps.filter(
      (item) => !item.monitor.isCancelledOrDisapproved && item.monitor.isUpcoming
    );
    const next7End = addDaysIso(monitorDate, 7);
    const upcomingNext7 = upcomingScheduled.filter((item) =>
      item.monitor.dates.some((d) => d > monitorDate && d <= next7End)
    );

    const teachingNeedingReliever = monitoredApps.filter(
      (item) =>
        !item.monitor.isCancelledOrDisapproved &&
        item.resolvedGroup === 'Teaching' &&
        (item.monitor.isOnDate || item.monitor.isUpcoming)
    );

    const uniqueOnLeaveNames = new Set(approvedOnDate.map((x) => x.resolvedEmployeeKey.toUpperCase()));
    const totalWorkforce = Math.max(personnelList.length, employeeRoster.length, uniqueOnLeaveNames.size);
    const onDutyCount = Math.max(0, totalWorkforce - uniqueOnLeaveNames.size);
    const coveragePct = totalWorkforce > 0 ? Math.round((onDutyCount / totalWorkforce) * 1000) / 10 : 100;

    return {
      onDateCount: activeOnDate.length,
      approvedOnDateCount: approvedOnDate.length,
      onDateTeaching: activeOnDate.filter((x) => x.resolvedGroup === 'Teaching').length,
      onDateNonTeaching: activeOnDate.filter((x) => x.resolvedGroup !== 'Teaching').length,
      upcomingCount: upcomingScheduled.length,
      upcomingNext7Count: upcomingNext7.length,
      relieverCount: teachingNeedingReliever.length,
      totalWorkforce,
      onDutyCount,
      coveragePct
    };
  }, [monitoredApps, monitorDate, personnelList.length, employeeRoster.length]);

  // Filtered rows for the monitoring table
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const next7End = addDaysIso(monitorDate, 7);

    return monitoredApps.filter((item) => {
      // Window filter
      if (windowFilter === 'today') {
        if (!item.monitor.dates.includes(monitorDate)) return false;
      } else if (windowFilter === 'active_upcoming') {
        const isCurrentOrFuture =
          item.monitor.isOnDate ||
          item.monitor.isUpcoming ||
          (item.monitor.isCancelledOrDisapproved && item.monitor.dates.some((d) => d >= monitorDate));
        if (!isCurrentOrFuture) return false;
      } else if (windowFilter === 'next7') {
        const inWindow = item.monitor.dates.some((d) => d >= monitorDate && d <= next7End);
        if (!inWindow) return false;
      } else if (windowFilter === 'month') {
        const inMonth = item.monitor.dates.some((d) => d.startsWith(calendarYm));
        if (!inMonth) return false;
      }

      // Group filter
      if (groupFilter !== 'ALL' && item.resolvedGroup !== groupFilter) return false;

      // Approval status filter
      if (approvalFilter === 'APPROVED' && (item.monitor.isPending || item.monitor.isCancelledOrDisapproved)) {
        return false;
      }
      if (approvalFilter === 'PENDING' && !item.monitor.isPending) return false;
      if (approvalFilter === 'DISAPPROVED' && !item.monitor.isCancelledOrDisapproved) return false;

      // Text search
      if (q) {
        const hay = `${item.resolvedEmployeeKey} ${item.resolvedPosition} ${item.leaveType} ${item.inclusiveDates} ${item.remarks || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monitoredApps, windowFilter, monitorDate, calendarYm, groupFilter, approvalFilter, searchQuery]);

  // Calendar matrix computation for `calendarYm`
  const calendarGrid = useMemo(() => {
    const [yrStr, moStr] = String(calendarYm || todayIso.slice(0, 7)).split('-');
    const year = Number(yrStr);
    const monthIndex = Number(moStr) - 1; // 0..11
    const firstDay = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const startWeekday = firstDay.getDay();

    const cells = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ empty: true, key: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const occupants = dateOccupancyMap.get(iso) || [];
      cells.push({
        empty: false,
        key: iso,
        day,
        iso,
        occupants,
        isWeekend: new Date(year, monthIndex, day).getDay() === 0 || new Date(year, monthIndex, day).getDay() === 6
      });
    }

    const overlapAlerts = cells
      .filter((c) => !c.empty && c.occupants.length >= 2)
      .map((c) => ({ iso: c.iso, count: c.occupants.length, names: c.occupants.map((o) => o.resolvedEmployeeKey) }));

    return {
      year,
      monthIndex,
      monthLabel: `${MONTH_NAMES[monthIndex] || moStr} ${year}`,
      cells,
      overlapAlerts
    };
  }, [calendarYm, dateOccupancyMap, todayIso]);

  const shiftCalendarMonth = (delta) => {
    const [yrStr, moStr] = calendarYm.split('-');
    const dt = new Date(Number(yrStr), Number(moStr) - 1 + delta, 1);
    setCalendarYm(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const selectedDateOccupants = dateOccupancyMap.get(monitorDate) || [];

  const handleSelectMonitorDate = (iso) => {
    if (!iso) return;
    setMonitorDate(iso);
    setCalendarYm(iso.slice(0, 7));
  };

  const handleExportCsv = () => {
    const headers = [
      'Monitor Date',
      'State',
      'Employee Name',
      'Position',
      'Group',
      'Leave Type',
      'Inclusive Dates',
      'Parsed Dates',
      'Days Applied',
      'Return To Duty',
      'Approval Status',
      'Classroom Reliever Needed',
      'Remarks'
    ];
    const lines = [headers.join(',')];
    filteredRows.forEach((row) => {
      const stMeta = STATE_BADGE_MAP[row.monitor.state] || STATE_BADGE_MAP.unparsed;
      const needsReliever =
        row.resolvedGroup === 'Teaching' && !row.monitor.isCancelledOrDisapproved && (row.monitor.isOnDate || row.monitor.isUpcoming)
          ? 'YES (DO 002, s. 2026)'
          : 'NO';
      lines.push(
        [
          monitorDate,
          stMeta.label,
          row.resolvedEmployeeKey,
          row.resolvedPosition,
          row.resolvedGroup,
          row.leaveType,
          row.inclusiveDates,
          row.monitor.dates.join('; '),
          row.workingDaysApplied ?? 0,
          row.monitor.returnToDutyDate || 'N/A',
          row.status || 'Approved',
          needsReliever,
          row.remarks || ''
        ]
          .map(csvEscape)
          .join(',')
      );
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OnLeave_Monitor_${schoolName.replace(/\s+/g, '_')}_${monitorDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    if (showToast) showToast(`Exported ${filteredRows.length} On-Leave monitoring rows to CSV.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Operational Header & Date Inspector Controls */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                🚦 Live Workforce &amp; Continuity Tracker
              </span>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                DepEd DO No. 002, s. 2026 Continuity Ready
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white mt-2">
              On-Leave Monitoring System — {schoolName}
            </h3>
            <p className="text-xs text-slate-400">
              Real-time attendance impact, upcoming approved CS Form No. 6 schedules, overlapping absence alerts, and classroom reliever flags.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                As Of Date:
              </span>
              <input
                type="date"
                value={monitorDate}
                onChange={(e) => handleSelectMonitorDate(e.target.value)}
                className="bg-transparent text-xs font-bold text-amber-300 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSelectMonitorDate(todayIso)}
              className="px-3 py-2 rounded-xl text-[11px] font-black uppercase bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              Today ({todayIso})
            </button>
            {nextScheduledIso && nextScheduledIso !== monitorDate && (
              <button
                type="button"
                onClick={() => {
                  handleSelectMonitorDate(nextScheduledIso);
                  setWindowFilter('today');
                }}
                className="px-3 py-2 rounded-xl text-[11px] font-black uppercase bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition"
                title="Jump directly to the next date with scheduled leave"
              >
                ⏭ Next Leave ({nextScheduledIso})
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-2 rounded-xl text-[11px] font-black uppercase bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 transition"
            >
              📥 Export Monitor CSV
            </button>
          </div>
        </div>

        {/* KPI Dashboard Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-rose-950/35 border border-rose-500/35 rounded-xl p-3.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
              🔴 On Leave ({monitorDate})
            </div>
            <div className="text-2xl font-black text-white mt-1">{kpis.onDateCount}</div>
            <div className="text-[11px] text-rose-200/80 mt-0.5">
              {kpis.onDateTeaching} Teaching · {kpis.onDateNonTeaching} Non-Teaching
            </div>
          </div>

          <div className="bg-orange-950/35 border border-orange-500/35 rounded-xl p-3.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-orange-300">
              🟠 Upcoming / Scheduled
            </div>
            <div className="text-2xl font-black text-white mt-1">{kpis.upcomingCount}</div>
            <div className="text-[11px] text-orange-200/80 mt-0.5">
              {kpis.upcomingNext7Count} filing(s) within next 7 days
            </div>
          </div>

          <div className="bg-amber-950/35 border border-amber-500/35 rounded-xl p-3.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              👩‍🏫 Needs Class Reliever
            </div>
            <div className="text-2xl font-black text-white mt-1">{kpis.relieverCount}</div>
            <div className="text-[11px] text-amber-200/80 mt-0.5">
              Teaching staff away on/after {monitorDate}
            </div>
          </div>

          <div className="bg-emerald-950/35 border border-emerald-500/35 rounded-xl p-3.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
              🟢 On-Duty Coverage
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-white">{kpis.coveragePct}%</span>
              <span className="text-xs font-bold text-emerald-300">
                ({kpis.onDutyCount}/{kpis.totalWorkforce} staff)
              </span>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.max(0, kpis.coveragePct))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'active_upcoming', label: '📅 Active & Upcoming' },
              { id: 'today', label: `🔴 On Date (${monitorDate})` },
              { id: 'next7', label: '🗓️ Next 7 Days' },
              { id: 'month', label: `📆 Month (${calendarYm})` },
              { id: 'all', label: `📋 All Records (${monitoredApps.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWindowFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition border ${
                  windowFilter === tab.id
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, leave type, date..."
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400 w-52"
            />
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            >
              <option value="ALL">All Personnel Groups</option>
              <option value="Teaching">👩‍🏫 Teaching Only</option>
              <option value="Non-Teaching">🏛️ Non-Teaching Only</option>
            </select>
            <select
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            >
              <option value="ALL">All Approval States</option>
              <option value="APPROVED">✅ Approved Only</option>
              <option value="PENDING">⏳ Pending Only</option>
              <option value="DISAPPROVED">⛔ Disapproved / Exigency</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Split View: Roster Table + Overlap Calendar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Monitored Leaves Table */}
        <div className="xl:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/50">
            <div className="text-xs font-black uppercase tracking-wider text-slate-200">
              Showing {filteredRows.length} Monitored Leave Application{filteredRows.length === 1 ? '' : 's'}
            </div>
            {canEdit && onOpenNewLeaveForm && (
              <button
                type="button"
                onClick={onOpenNewLeaveForm}
                className="text-[11px] font-black uppercase px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 transition"
              >
                + File CS Form No. 6
              </button>
            )}
          </div>

          {filteredRows.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="text-2xl">🟢</div>
              <div className="text-sm font-bold text-slate-200">
                No personnel match this On-Leave filter window ({monitorDate}).
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                All staff are currently on duty for this selection, or try switching to <strong>All Records</strong> or clicking a highlighted date on the monthly calendar.
              </p>
              <div className="pt-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setWindowFilter('all')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
                >
                  View All Historical &amp; Scheduled ({monitoredApps.length})
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {filteredRows.map((item) => {
                const badge = STATE_BADGE_MAP[item.monitor.state] || STATE_BADGE_MAP.unparsed;
                const needsReliever =
                  item.resolvedGroup === 'Teaching' &&
                  !item.monitor.isCancelledOrDisapproved &&
                  (item.monitor.isOnDate || item.monitor.isUpcoming);

                return (
                  <div
                    key={item.id || `${item.resolvedEmployeeKey}-${item.inclusiveDates}-${item.dateOfFiling}`}
                    className="p-4 hover:bg-slate-950/55 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${badge.cls}`}
                        >
                          <span>{badge.icon}</span>
                          <span>{badge.label}</span>
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {item.resolvedGroup === 'Teaching' ? '👩‍🏫 Teaching' : '🏛️ Non-Teaching'}
                        </span>
                        {needsReliever && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/40">
                            🚨 Assign Class Reliever (DO 002)
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => onInspectEmployee && onInspectEmployee(item.resolvedEmployeeKey)}
                          className="text-sm font-black text-white hover:text-amber-300 transition text-left"
                          title="Inspect staff leave credit ledger"
                        >
                          {item.resolvedEmployeeKey}
                        </button>
                        <span className="text-xs text-slate-400">{item.resolvedPosition}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        <span className="font-bold text-amber-300">
                          {item.leaveType}
                        </span>
                        <span className="text-slate-300">
                          📅 <strong>{item.inclusiveDates || 'Unspecified'}</strong>{' '}
                          <span className="text-slate-400">({item.workingDaysApplied || item.monitor.dates.length || 0} day(s))</span>
                        </span>
                        {item.monitor.returnToDutyDate && !item.monitor.isCancelledOrDisapproved && (
                          <span className="text-emerald-300 font-semibold">
                            ↩ Return to Duty: <strong>{item.monitor.returnToDutyDate}</strong>
                          </span>
                        )}
                      </div>

                      {item.monitor.dates.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {item.monitor.dates.slice(0, 8).map((dIso) => (
                            <button
                              key={dIso}
                              type="button"
                              onClick={() => handleSelectMonitorDate(dIso)}
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded border transition ${
                                dIso === monitorDate
                                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-black'
                                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              {dIso}
                            </button>
                          ))}
                          {item.monitor.dates.length > 8 && (
                            <span className="text-[10px] text-slate-500 px-1">
                              +{item.monitor.dates.length - 8} more days
                            </span>
                          )}
                        </div>
                      )}

                      {item.remarks && (
                        <div className="text-[11px] text-slate-400 italic truncate max-w-2xl">
                          Note: {item.remarks}
                        </div>
                      )}
                    </div>

                    {/* Row Actions */}
                    <div className="flex flex-wrap md:flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPrintForm && onPrintForm(item)}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-black uppercase bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition whitespace-nowrap"
                      >
                        🖨️ View CS Form 6
                      </button>
                      {canEdit && onQuickDecision && (
                        <div className="flex gap-1.5">
                          {item.status !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => onQuickDecision(item, 'Approved')}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase bg-emerald-600/25 hover:bg-emerald-600/45 text-emerald-200 border border-emerald-500/40 transition"
                            >
                              ✓ Approve
                            </button>
                          )}
                          {item.status !== 'Disapproved' && (
                            <button
                              type="button"
                              onClick={() => onQuickDecision(item, 'Disapproved')}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase bg-rose-600/20 hover:bg-rose-600/40 text-rose-200 border border-rose-500/40 transition"
                            >
                              ✕ Disapprove
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Monthly Overlap Heatmap Calendar & Selected Date Roll Call */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => shiftCalendarMonth(-1)}
                className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold"
              >
                ◀
              </button>
              <div className="text-center">
                <div className="text-xs font-black uppercase tracking-wider text-white">
                  {calendarGrid.monthLabel}
                </div>
                <div className="text-[10px] text-slate-400">
                  Leave Overlap Heatmap (Click a Day)
                </div>
              </div>
              <button
                type="button"
                onClick={() => shiftCalendarMonth(1)}
                className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold"
              >
                ▶
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-black uppercase text-slate-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarGrid.cells.map((cell) => {
                if (cell.empty) {
                  return <div key={cell.key} className="h-10 rounded-lg bg-slate-950/30" />;
                }
                const count = cell.occupants.length;
                const isSelected = cell.iso === monitorDate;
                const isToday = cell.iso === todayIso;
                let tone = 'bg-slate-950/80 text-slate-300 border-slate-800/80 hover:border-slate-600';
                if (count >= 2) {
                  tone = 'bg-rose-500/25 text-rose-100 border-rose-500/60 hover:bg-rose-500/35';
                } else if (count === 1) {
                  tone = 'bg-amber-500/20 text-amber-100 border-amber-500/50 hover:bg-amber-500/30';
                } else if (cell.isWeekend) {
                  tone = 'bg-slate-950/40 text-slate-500 border-slate-900';
                }

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => handleSelectMonitorDate(cell.iso)}
                    title={
                      count > 0
                        ? `${cell.iso}: ${count} staff on leave (${cell.occupants.map((o) => o.resolvedEmployeeKey).join('; ')})`
                        : cell.iso
                    }
                    className={`h-10 rounded-lg border flex flex-col items-center justify-center relative transition ${tone} ${
                      isSelected ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-950' : ''
                    }`}
                  >
                    <span className={`text-[11px] font-bold leading-none ${isToday ? 'underline text-emerald-300' : ''}`}>
                      {cell.day}
                    </span>
                    {count > 0 && (
                      <span className="text-[9px] font-black leading-none mt-0.5 text-amber-200">
                        {count} out
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
              <span>🟡 1 Staff Out</span>
              <span>🔴 2+ Overlapping Leaves</span>
              <span className="text-emerald-300 font-bold">_ Today</span>
            </div>
          </div>

          {/* Selected Day Roll Call */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                📌 Away on {monitorDate}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                {selectedDateOccupants.length} staff
              </span>
            </div>

            {selectedDateOccupants.length === 0 ? (
              <div className="text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-3">
                ✅ 100% scheduled school workforce available on <strong>{monitorDate}</strong>.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDateOccupants.map((occ) => (
                  <div
                    key={`${occ.id}-${monitorDate}`}
                    className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">
                        {occ.resolvedEmployeeKey}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {occ.leaveType} · Return: {occ.monitor.returnToDutyDate || 'TBD'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPrintForm && onPrintForm(occ)}
                      className="text-[10px] font-black px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 shrink-0"
                    >
                      Form 6
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Exigency / Overlapping Leave Warnings in Selected Month */}
          {calendarGrid.overlapAlerts.length > 0 && (
            <div className="bg-rose-950/30 border border-rose-500/40 rounded-2xl p-4 space-y-2">
              <div className="text-[11px] font-black uppercase tracking-wider text-rose-300">
                ⚠️ Overlapping Leave Alerts ({calendarGrid.monthLabel})
              </div>
              <p className="text-[11px] text-rose-200/80">
                Multiple personnel are approved/pending away on the same date(s). Verify coverage or invoke Exigency of Service before final approval.
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {calendarGrid.overlapAlerts.map((al) => (
                  <button
                    key={al.iso}
                    type="button"
                    onClick={() => handleSelectMonitorDate(al.iso)}
                    className="w-full text-left bg-slate-950/70 hover:bg-slate-950 border border-rose-500/30 rounded-lg px-2.5 py-1.5 text-[11px] transition"
                  >
                    <span className="font-mono font-bold text-rose-300">{al.iso}</span>{' '}
                    <span className="text-slate-300">({al.count} staff):</span>{' '}
                    <span className="text-slate-400">{al.names.join(' • ')}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
