import React, { useMemo, useState } from 'react';
import {
  acknowledgeDistrictEvent,
  deleteDistrictEvent,
  saveDistrictEvent
} from '../services/api';

const AUDIENCE_OPTIONS = ['School Heads', 'Teaching Staff', 'Non-Teaching Staff'];

const CATEGORY_OPTIONS = [
  'Urgent Advisory / Memo',
  'School Heads Conference (ManCom)',
  'INSET / LAC Training',
  'Compliance Deadline',
  'Co-Curricular / District Event',
  'Wellness & Personnel Advisory',
  'School Campus Activity'
];

const PRIORITY_STYLE = {
  Urgent: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  High: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Normal: 'bg-sky-500/15 text-sky-300 border-sky-500/40'
};

const computeDaysCountdown = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(`${String(dateStr).substring(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
};

const renderCountdownBadge = (dateStr, labelPrefix = 'Starts') => {
  const diff = computeDaysCountdown(dateStr);
  if (diff === null) return null;
  if (diff < 0) {
    return (
      <span className="bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-black px-2 py-0.5 rounded uppercase">
        ⚪ {labelPrefix} {Math.abs(diff)}d ago ({dateStr})
      </span>
    );
  }
  if (diff === 0) {
    return (
      <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded uppercase animate-pulse">
        🔴 {labelPrefix} TODAY ({dateStr})
      </span>
    );
  }
  if (diff <= 3) {
    return (
      <span className="bg-rose-500/20 text-rose-200 border border-rose-500/50 text-[10px] font-black px-2 py-0.5 rounded uppercase">
        ⏰ {labelPrefix} IN {diff} {diff === 1 ? 'DAY' : 'DAYS'} ({dateStr})
      </span>
    );
  }
  if (diff <= 7) {
    return (
      <span className="bg-amber-500/20 text-amber-200 border border-amber-500/40 text-[10px] font-black px-2 py-0.5 rounded uppercase">
        🟠 {labelPrefix} IN {diff} DAYS ({dateStr})
      </span>
    );
  }
  return (
    <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-black px-2 py-0.5 rounded uppercase">
      📅 {labelPrefix} {dateStr} ({diff}d left)
    </span>
  );
};

export default function ProgramsEventsSection({
  districtEvents = [],
  districtFeed = [],
  schoolsDirectory = [],
  currentUser = null,
  isSystemAdmin = false,
  loggedInSchoolId = '',
  onReloadEvents,
  onOpenLogin,
  onVisitSchool,
  showToast
}) {
  const [audienceTab, setAudienceTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('ALL');
  const [expandedAckId, setExpandedAckId] = useState(null);
  const [showComposer, setShowComposer] = useState(false);
  const [saving, setSaving] = useState(false);

  const canPublish = Boolean(isSystemAdmin || loggedInSchoolId);
  const defaultScopeSid = isSystemAdmin ? 'DISTRICT' : (loggedInSchoolId || 'DISTRICT');
  const mySchoolObj = schoolsDirectory.find((s) => String(s.school_id) === String(loggedInSchoolId));

  const emptyForm = {
    id: null,
    schoolId: defaultScopeSid,
    scopeLabel: isSystemAdmin
      ? 'UMINGAN DISTRICT II (ALL 30+ SCHOOLS)'
      : `${mySchoolObj?.name || `School ${loggedInSchoolId}`} (${loggedInSchoolId})`,
    category: isSystemAdmin ? 'Urgent Advisory / Memo' : 'School Campus Activity',
    priority: isSystemAdmin ? 'Urgent' : 'High',
    targetAudiences: ['School Heads', 'Teaching Staff', 'Non-Teaching Staff'],
    title: '',
    description: '',
    eventDate: new Date(Date.now() + 86400000).toISOString().substring(0, 10),
    eventTime: '08:30 AM - 12:00 NN',
    deadlineDate: '',
    venueOrLink: isSystemAdmin ? 'District Office / Google Meet' : (mySchoolObj?.name || 'School Campus'),
    memoRefNumber: '',
    requiredAction: '',
    attachmentUrl: '',
    isPinned: isSystemAdmin
  };

  const [form, setForm] = useState(emptyForm);

  const applyBroadcastPreset = (presetType) => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().substring(0, 10);
    if (presetType === 'URGENT') {
      setForm((p) => ({
        ...p,
        category: 'Urgent Advisory / Memo',
        priority: 'Urgent',
        targetAudiences: ['School Heads', 'Teaching Staff', 'Non-Teaching Staff'],
        isPinned: true,
        eventDate: tomorrow,
        deadlineDate: tomorrow,
        requiredAction: 'Immediate cascading to all school personnel; click Acknowledge once briefed.'
      }));
    } else if (presetType === 'MANCOM') {
      setForm((p) => ({
        ...p,
        category: 'School Heads Conference (ManCom)',
        priority: 'High',
        targetAudiences: ['School Heads'],
        isPinned: true,
        requiredAction: 'Mandatory attendance of all School Heads / TICs. Bring school compliance summary.'
      }));
    } else if (presetType === 'TEACHING') {
      setForm((p) => ({
        ...p,
        category: 'INSET / LAC Training',
        priority: 'High',
        targetAudiences: ['Teaching Staff', 'School Heads'],
        requiredAction: 'All Classroom Teachers & Master Teachers are directed to attend / participate.'
      }));
    } else if (presetType === 'NON_TEACHING') {
      setForm((p) => ({
        ...p,
        category: 'Wellness & Personnel Advisory',
        priority: 'High',
        targetAudiences: ['Non-Teaching Staff', 'School Heads'],
        requiredAction: 'For all AO II, PDO I, ADAS, and non-teaching personnel action.'
      }));
    } else if (presetType === 'DEADLINE') {
      setForm((p) => ({
        ...p,
        category: 'Compliance Deadline',
        priority: 'Urgent',
        targetAudiences: ['School Heads', 'Non-Teaching Staff'],
        isPinned: true,
        requiredAction: 'Upload required MOV / submission to Documents Hub before cut-off date.'
      }));
    }
  };

  const toggleAudience = (aud) => {
    setForm((prev) => {
      const exists = prev.targetAudiences.includes(aud);
      const next = exists ? prev.targetAudiences.filter((x) => x !== aud) : [...prev.targetAudiences, aud];
      return { ...prev, targetAudiences: next.length ? next : [aud] };
    });
  };

  const openCreateForm = () => {
    setForm({
      ...emptyForm,
      schoolId: defaultScopeSid,
      scopeLabel: isSystemAdmin
        ? 'UMINGAN DISTRICT II (ALL 30+ SCHOOLS)'
        : `${mySchoolObj?.name || `School ${loggedInSchoolId}`} (${loggedInSchoolId})`
    });
    setShowComposer(true);
  };

  const openEditForm = (ev) => {
    setForm({
      ...emptyForm,
      ...ev,
      targetAudiences: Array.isArray(ev.targetAudiences) && ev.targetAudiences.length ? ev.targetAudiences : AUDIENCE_OPTIONS
    });
    setShowComposer(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canPublish) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    setSaving(true);
    try {
      const targetSid = isSystemAdmin ? (form.schoolId || 'DISTRICT') : loggedInSchoolId;
      const scopeMatch = schoolsDirectory.find((s) => String(s.school_id) === String(targetSid));
      await saveDistrictEvent({
        ...form,
        schoolId: targetSid,
        scopeLabel:
          targetSid === 'DISTRICT'
            ? 'UMINGAN DISTRICT II (ALL 30+ SCHOOLS)'
            : `${scopeMatch?.name || `School ${targetSid}`} (${targetSid})`,
        postedBy: currentUser?.name || (isSystemAdmin ? 'PSDS' : 'School Head'),
        postedRole: currentUser?.role || (isSystemAdmin ? 'Superintendent' : 'School Personnel')
      });
      if (onReloadEvents) await onReloadEvents();
      setShowComposer(false);
      showToast(form.id ? 'Program/Advisory updated & live!' : 'Early Advisory dispatched to portal! 📢', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to publish advisory.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete advisory "${ev.title}"?`)) return;
    try {
      await deleteDistrictEvent(ev.id, ev.schoolId);
      if (onReloadEvents) await onReloadEvents();
      showToast('Advisory deleted.', 'success');
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleAcknowledge = async (ev) => {
    if (!currentUser) {
      showToast('Please sign in first so your School & Name are recorded as Informed.', 'info');
      if (onOpenLogin) onOpenLogin();
      return;
    }
    try {
      await acknowledgeDistrictEvent(ev.id, {
        schoolId: currentUser.school_id || currentUser.schoolId || 'DISTRICT',
        name: currentUser.name || currentUser.email,
        role: currentUser.role || 'School Personnel'
      });
      if (onReloadEvents) await onReloadEvents();
      showToast('Confirmed! Your School/Account is now marked Informed. ✅', 'success');
    } catch (err) {
      showToast(err.message || 'Could not confirm acknowledgement.', 'error');
    }
  };

  const handleCopyBlastText = (ev) => {
    const audiences = (ev.targetAudiences || []).join(', ');
    const lines = [
      `📢 [UMINGAN DISTRICT II ${String(ev.priority || 'ADVISORY').toUpperCase()}]`,
      `${ev.title}`,
      ev.memoRefNumber ? `📄 Ref: ${ev.memoRefNumber}` : '',
      `🎯 Attention: ${audiences}`,
      ev.eventDate ? `📅 Date & Time: ${ev.eventDate}${ev.eventTime ? ` (${ev.eventTime})` : ''}` : '',
      ev.deadlineDate ? `⏳ Deadline: ${ev.deadlineDate}` : '',
      ev.venueOrLink ? `📍 Venue/Link: ${ev.venueOrLink}` : '',
      ev.requiredAction ? `✅ Action Required: ${ev.requiredAction}` : '',
      `📝 Details: ${ev.description}`,
      `🔗 View & Acknowledge: https://deped-school-cms.vercel.app`
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(lines);
      showToast('Copied Group Chat / SMS advisory blast! Paste straight into Messenger / Viber.', 'success');
    }
  };

  const handleDownloadIcs = (ev) => {
    const dateBase = (ev.eventDate || ev.deadlineDate || new Date().toISOString().substring(0, 10)).replace(/-/g, '');
    const titleSafe = String(ev.title || 'DepEd Event').replace(/[\r\n,;]/g, ' ');
    const descSafe = String(`${ev.description || ''} | Action: ${ev.requiredAction || 'None'}`).replace(/[\r\n]/g, '\\n');
    const locSafe = String(ev.venueOrLink || 'UMINGAN DISTRICT II').replace(/[\r\n,;]/g, ' ');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DepEd Umingan District II//Early Advisory//EN',
      'BEGIN:VEVENT',
      `UID:umingan-ev-${ev.id}@deped-school-cms.vercel.app`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
      `DTSTART;VALUE=DATE:${dateBase}`,
      `DTEND;VALUE=DATE:${dateBase}`,
      `SUMMARY:${titleSafe}`,
      `DESCRIPTION:${descSafe}`,
      `LOCATION:${locSafe}`,
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:Reminder 1 Day Before: ${titleSafe}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DepEd_Advisory_${dateBase}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Calendar reminder (.ics) downloaded with 1-day early alert! 📅', 'success');
  };

  // Summary metrics
  const urgentCount = districtEvents.filter((e) => e.priority === 'Urgent' || e.isPinned).length;
  const upcomingDeadlinesCount = districtEvents.filter((e) => {
    const d = computeDaysCountdown(e.deadlineDate || e.eventDate);
    return d !== null && d >= 0 && d <= 7;
  }).length;
  const headsCount = districtEvents.filter((e) => (e.targetAudiences || []).includes('School Heads')).length;
  const teachingCount = districtEvents.filter((e) => (e.targetAudiences || []).includes('Teaching Staff')).length;
  const nonTeachingCount = districtEvents.filter((e) => (e.targetAudiences || []).includes('Non-Teaching Staff')).length;

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (districtEvents || []).filter((ev) => {
      const auds = ev.targetAudiences || [];
      if (audienceTab === 'URGENT' && ev.priority !== 'Urgent' && !ev.isPinned) return false;
      if (audienceTab === 'SCHOOL_HEADS' && !auds.includes('School Heads')) return false;
      if (audienceTab === 'TEACHING' && !auds.includes('Teaching Staff')) return false;
      if (audienceTab === 'NON_TEACHING' && !auds.includes('Non-Teaching Staff')) return false;
      if (audienceTab === 'DEADLINES') {
        const d = computeDaysCountdown(ev.deadlineDate || ev.eventDate);
        if (d === null || d < 0) return false;
      }
      if (schoolFilter !== 'ALL' && String(ev.schoolId) !== String(schoolFilter)) return false;
      if (!q) return true;
      return (
        (ev.title || '').toLowerCase().includes(q) ||
        (ev.description || '').toLowerCase().includes(q) ||
        (ev.memoRefNumber || '').toLowerCase().includes(q) ||
        (ev.venueOrLink || '').toLowerCase().includes(q) ||
        (ev.requiredAction || '').toLowerCase().includes(q) ||
        (ev.scopeLabel || '').toLowerCase().includes(q)
      );
    });
  }, [districtEvents, audienceTab, searchQuery, schoolFilter]);

  const schoolEventPosts = useMemo(
    () => (districtFeed || []).filter((p) => String(p.module_type || '').toLowerCase() === 'events'),
    [districtFeed]
  );

  const canModifyEvent = (ev) => {
    if (isSystemAdmin) return true;
    return Boolean(loggedInSchoolId && String(ev.schoolId) === String(loggedInSchoolId));
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-6 md:p-8 border-t-8 border-t-amber-400 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-rose-500/15 text-rose-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-rose-500/30 uppercase tracking-widest">
              📢 Early-Warning Programs, Events &amp; Advisories Hub
            </span>
            <span className="text-[11px] font-mono text-emerald-300 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
              {schoolsDirectory.length} Connected Schools • Real-Time Dispatch
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-white">
            UMINGAN DISTRICT II Coordination &amp; Early Notice System
          </h2>
          <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
            Centralized rapid-alert board so <strong>School Heads</strong>, <strong>Teaching Personnel</strong>, and <strong>Non-Teaching Staff</strong> receive district memos, deadlines, ManCom schedules, and school activities at the earliest time — with 1-click Messenger/GC blast &amp; read-receipt confirmation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canPublish ? (
            <button
              type="button"
              onClick={openCreateForm}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 flex items-center gap-1.5 transition"
            >
              <span>📢</span>
              <span>+ Broadcast Advisory / Event</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="bg-blue-600 hover:bg-blue-500 text-white font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg transition"
            >
              🔑 Sign In to Broadcast / Acknowledge
            </button>
          )}
        </div>
      </div>

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => setAudienceTab('URGENT')}
          className="glass-card p-3.5 rounded-xl text-left border-l-4 border-l-rose-500 hover:bg-slate-900/80 transition"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase">Urgent / Pinned Alerts</div>
          <div className="text-2xl font-black text-rose-300 font-mono">{urgentCount}</div>
        </button>
        <button
          type="button"
          onClick={() => setAudienceTab('DEADLINES')}
          className="glass-card p-3.5 rounded-xl text-left border-l-4 border-l-amber-400 hover:bg-slate-900/80 transition"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase">Next 7 Days Deadlines</div>
          <div className="text-2xl font-black text-amber-300 font-mono">{upcomingDeadlinesCount}</div>
        </button>
        <button
          type="button"
          onClick={() => setAudienceTab('SCHOOL_HEADS')}
          className="glass-card p-3.5 rounded-xl text-left border-l-4 border-l-blue-400 hover:bg-slate-900/80 transition"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase">For School Heads</div>
          <div className="text-2xl font-black text-blue-300 font-mono">{headsCount}</div>
        </button>
        <button
          type="button"
          onClick={() => setAudienceTab('TEACHING')}
          className="glass-card p-3.5 rounded-xl text-left border-l-4 border-l-emerald-400 hover:bg-slate-900/80 transition"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase">For Teaching Staff</div>
          <div className="text-2xl font-black text-emerald-300 font-mono">{teachingCount}</div>
        </button>
        <button
          type="button"
          onClick={() => setAudienceTab('NON_TEACHING')}
          className="glass-card p-3.5 rounded-xl text-left border-l-4 border-l-purple-400 hover:bg-slate-900/80 transition"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase">For Non-Teaching Staff</div>
          <div className="text-2xl font-black text-purple-300 font-mono">{nonTeachingCount}</div>
        </button>
      </div>

      {/* Inline Broadcast Publisher */}
      {showComposer && canPublish && (
        <form onSubmit={handleSave} className="glass-panel p-5 md:p-6 rounded-2xl border-2 border-amber-400/50 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest">
                Early Notification Broadcaster ({isSystemAdmin ? 'PSDS District-Wide Dispatch' : `School ${loggedInSchoolId} Dispatch`})
              </span>
              <h3 className="text-base font-black text-white">
                {form.id ? 'Edit Advisory / Event Dispatch' : 'Publish Early Advisory, Program or Deadline'}
              </h3>
            </div>
            <button type="button" onClick={() => setShowComposer(false)} className="text-slate-400 hover:text-white text-xs font-black">
              ✕ Cancel
            </button>
          </div>

          {/* 1-Click Presets */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-400 font-bold mr-1">⚡ Quick Templates:</span>
            <button type="button" onClick={() => applyBroadcastPreset('URGENT')} className="bg-rose-600/20 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/40 px-2.5 py-1 rounded-lg font-bold">
              🔴 Urgent Advisory
            </button>
            <button type="button" onClick={() => applyBroadcastPreset('MANCOM')} className="bg-blue-600/20 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/40 px-2.5 py-1 rounded-lg font-bold">
              🏛️ School Heads ManCom
            </button>
            <button type="button" onClick={() => applyBroadcastPreset('TEACHING')} className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/40 px-2.5 py-1 rounded-lg font-bold">
              👩‍🏫 Teaching INSET / LAC
            </button>
            <button type="button" onClick={() => applyBroadcastPreset('NON_TEACHING')} className="bg-purple-600/20 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/40 px-2.5 py-1 rounded-lg font-bold">
              🧾 Non-Teaching Staff Update
            </button>
            <button type="button" onClick={() => applyBroadcastPreset('DEADLINE')} className="bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 border border-amber-500/40 px-2.5 py-1 rounded-lg font-bold">
              ⏳ Compliance Cut-Off
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Urgency Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
              >
                <option value="Urgent">🔴 Urgent (Top Alert Ticker)</option>
                <option value="High">🟠 High Priority</option>
                <option value="Normal">🔵 Standard Scheduled</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Memo / Advisory Ref #</label>
              <input
                type="text"
                placeholder="e.g. Dist-Memo-2026-125"
                value={form.memoRefNumber}
                onChange={(e) => setForm({ ...form, memoRefNumber: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            {isSystemAdmin && (
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Broadcast Scope</label>
                <select
                  value={form.schoolId}
                  onChange={(e) => setForm({ ...form, schoolId: e.target.value })}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-amber-300 font-bold"
                >
                  <option value="DISTRICT">🌐 All Schools (UMINGAN DISTRICT II)</option>
                  {schoolsDirectory.map((s) => (
                    <option key={s.school_id} value={s.school_id}>{s.school_id} — {s.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className={isSystemAdmin ? 'md:col-span-2' : 'md:col-span-3'}>
              <label className="text-[10px] font-bold uppercase text-slate-400">Target Personnel (Click all that need early notice)</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {AUDIENCE_OPTIONS.map((aud) => {
                  const active = form.targetAudiences.includes(aud);
                  return (
                    <button
                      key={aud}
                      type="button"
                      onClick={() => toggleAudience(aud)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                        active
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      {active ? '✓ ' : ''}{aud}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="text-[10px] font-bold uppercase text-slate-400">Headline / Subject *</label>
              <input
                type="text"
                required
                placeholder="e.g. URGENT: Early Submission of Q4 Reports & District INSET Schedule"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
              />
            </div>

            <div className="md:col-span-3">
              <label className="text-[10px] font-bold uppercase text-slate-400">Full Advisory Details *</label>
              <textarea
                required
                rows={3}
                placeholder="Clear instructions for School Heads, Teachers, and Non-Teaching Staff..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Event / Implementation Date *</label>
              <input
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Time</label>
              <input
                type="text"
                placeholder="e.g. 08:30 AM - 04:00 PM"
                value={form.eventTime}
                onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-amber-300">Submission / Action Deadline</label>
              <input
                type="date"
                value={form.deadlineDate}
                onChange={(e) => setForm({ ...form, deadlineDate: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Venue or Google Meet / Zoom Link</label>
              <input
                type="text"
                placeholder="e.g. Covered Court or https://meet.google.com/..."
                value={form.venueOrLink}
                onChange={(e) => setForm({ ...form, venueOrLink: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Required Action Checklist</label>
              <input
                type="text"
                placeholder="e.g. Bring signed SF1 / Acknowledge receipt"
                value={form.requiredAction}
                onChange={(e) => setForm({ ...form, requiredAction: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400">Attachment / Memo URL (Optional)</label>
              <input
                type="url"
                placeholder="https://..."
                value={form.attachmentUrl}
                onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
                className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <label className="flex items-center gap-2 text-xs font-bold text-rose-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
              />
              📌 Pin to Top Global Early-Warning Ticker Across Portal
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowComposer(false)} className="bg-slate-800 text-slate-300 px-4 py-2 rounded-xl text-xs font-bold">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-5 py-2 rounded-xl text-xs uppercase disabled:opacity-50">
                {saving ? 'Dispatching...' : '📢 Publish Early Advisory'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="glass-card p-3.5 rounded-2xl space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: `🌐 All (${districtEvents.length})` },
            { id: 'URGENT', label: `🔴 Urgent (${urgentCount})` },
            { id: 'SCHOOL_HEADS', label: `🏛️ School Heads (${headsCount})` },
            { id: 'TEACHING', label: `👩‍🏫 Teaching (${teachingCount})` },
            { id: 'NON_TEACHING', label: `🧾 Non-Teaching (${nonTeachingCount})` },
            { id: 'DEADLINES', label: `⏳ Deadlines (${upcomingDeadlinesCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAudienceTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase transition ${
                audienceTab === tab.id
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search advisory title, memo #, required action, venue..."
            className="md:col-span-8 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none"
          />
          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="md:col-span-4 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 font-bold outline-none"
          >
            <option value="ALL">All Issuers (District + Schools)</option>
            <option value="DISTRICT">UMINGAN DISTRICT II (PSDS Office)</option>
            {schoolsDirectory.map((s) => (
              <option key={s.school_id} value={s.school_id}>{s.school_id} — {s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Dispatches Feed */}
      <div className="space-y-4">
        {filteredEvents.length === 0 ? (
          <div className="glass-card p-10 rounded-2xl text-center text-xs text-slate-400 italic">
            No programs, events, or early advisories match the selected filters.
          </div>
        ) : (
          filteredEvents.map((ev) => {
            const acks = ev.acknowledgements || [];
            const ackedSchoolIds = new Set(acks.map((a) => String(a.schoolId || '')));
            const pendingSchools = schoolsDirectory.filter((s) => !ackedSchoolIds.has(String(s.school_id)));
            const mySid = String(currentUser?.school_id || currentUser?.schoolId || 'DISTRICT');
            const myName = String(currentUser?.name || currentUser?.email || '');
            const alreadyAcked =
              Boolean(currentUser) &&
              acks.some(
                (a) =>
                  String(a.schoolId || '').toUpperCase() === mySid.toUpperCase() &&
                  String(a.name || '').toUpperCase() === myName.toUpperCase()
              );
            const pBadge = PRIORITY_STYLE[ev.priority] || PRIORITY_STYLE.Normal;
            const isVenueUrl = /^https?:\/\//i.test(String(ev.venueOrLink || ''));

            return (
              <div
                key={ev.id}
                className={`glass-card p-5 md:p-6 rounded-2xl space-y-3.5 border-l-4 ${
                  ev.priority === 'Urgent'
                    ? 'border-l-rose-500'
                    : ev.priority === 'High'
                      ? 'border-l-amber-400'
                      : 'border-l-blue-500'
                }`}
              >
                {/* Top Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded border uppercase ${pBadge}`}>
                      {ev.priority === 'Urgent' ? '🔴 URGENT' : ev.priority === 'High' ? '🟠 IMPORTANT' : '🔵 SCHEDULED'}
                    </span>
                    <span className="bg-slate-800 text-amber-200 text-[10px] font-black px-2 py-0.5 rounded border border-slate-700 uppercase">
                      {ev.category}
                    </span>
                    {ev.memoRefNumber && (
                      <span className="bg-blue-950 text-blue-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-blue-800">
                        {ev.memoRefNumber}
                      </span>
                    )}
                    {ev.isPinned && (
                      <span className="text-[10px] font-black text-rose-300">📌 PINNED ALERT</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderCountdownBadge(ev.eventDate, 'Event')}
                    {ev.deadlineDate && ev.deadlineDate !== ev.eventDate && renderCountdownBadge(ev.deadlineDate, 'Deadline')}
                  </div>
                </div>

                {/* Title & Issuer */}
                <div>
                  <h3 className="text-lg font-black text-white leading-snug">{ev.title}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Issued by: <strong className="text-amber-300">{ev.postedBy || 'UMINGAN DISTRICT II'}</strong> ({ev.scopeLabel})
                  </p>
                </div>

                {/* Target Audience Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Target Audience:</span>
                  {(ev.targetAudiences || []).map((aud) => (
                    <span key={aud} className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-black px-2 py-0.5 rounded-full">
                      ✓ {aud}
                    </span>
                  ))}
                </div>

                {/* Body */}
                <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{ev.description}</p>

                {/* Logistics & Action Required Box */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 bg-slate-950/75 p-3.5 rounded-xl border border-slate-800 text-xs">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">📅 Schedule &amp; Venue</div>
                    <div className="font-bold text-white mt-0.5">
                      {ev.eventDate || 'TBA'} {ev.eventTime ? `• ${ev.eventTime}` : ''}
                    </div>
                    {isVenueUrl ? (
                      <a href={ev.venueOrLink} target="_blank" rel="noreferrer" className="text-[11px] text-blue-400 hover:underline font-bold">
                        🔗 Join / Open Link →
                      </a>
                    ) : (
                      <div className="text-[11px] text-slate-300">{ev.venueOrLink || 'TBA'}</div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <div className="text-[10px] font-bold text-amber-300 uppercase">✅ Required Action / Early Compliance</div>
                    <div className="text-[11px] text-slate-200 mt-0.5 font-medium">
                      {ev.requiredAction || 'Disseminate immediately to concerned school heads and personnel.'}
                    </div>
                    {ev.attachmentUrl && (
                      <a
                        href={ev.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block mt-1 text-[11px] text-sky-300 font-bold hover:underline"
                      >
                        📎 Open Attached Memorandum / Guidelines
                      </a>
                    )}
                  </div>
                </div>

                {/* Early Action Bar + Acknowledgement Tracker */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAcknowledge(ev)}
                      disabled={alreadyAcked}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase transition flex items-center gap-1.5 ${
                        alreadyAcked
                          ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow'
                      }`}
                    >
                      <span>{alreadyAcked ? '✅ Confirmed Informed' : '✅ Acknowledge / Mark Informed'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedAckId(expandedAckId === ev.id ? null : ev.id)}
                      className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-xl text-[11px] font-bold transition"
                    >
                      👁️ Informed: {ackedSchoolIds.size}/{schoolsDirectory.length} Schools ({acks.length} Staff)
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyBlastText(ev)}
                      className="bg-blue-600/25 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/40 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase transition"
                    >
                      📲 Copy GC / SMS Blast
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(ev)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase transition"
                    >
                      📅 Calendar (.ICS)
                    </button>
                    {canModifyEvent(ev) && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(ev)}
                          className="bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 px-2.5 py-1.5 rounded-xl text-[10px] font-bold"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          className="bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 px-2.5 py-1.5 rounded-xl text-[10px] font-bold"
                        >
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Expandable Read-Receipt Compliance Drawer */}
                {expandedAckId === ev.id && (
                  <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-[10px] font-black uppercase text-emerald-300 mb-1.5">
                          ✅ Confirmed Informed ({acks.length})
                        </div>
                        {acks.length === 0 ? (
                          <p className="text-[11px] text-slate-500 italic">No acknowledgements recorded yet.</p>
                        ) : (
                          <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                            {acks.map((a, i) => (
                              <div key={i} className="bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800 flex justify-between items-center text-[11px]">
                                <span>
                                  <strong className="text-white">{a.name}</strong>{' '}
                                  <span className="text-slate-400">({a.role} • {a.schoolId})</span>
                                </span>
                                <span className="text-[10px] text-emerald-400 font-mono">
                                  {a.acknowledgedAt ? new Date(a.acknowledgedAt).toLocaleDateString() : 'Confirmed'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="text-[10px] font-black uppercase text-amber-300 mb-1.5">
                          ⏳ Awaiting School Confirmation ({pendingSchools.length})
                        </div>
                        <div className="flex flex-wrap gap-1 max-h-40 overflow-y-auto">
                          {pendingSchools.map((s) => (
                            <button
                              key={s.school_id}
                              type="button"
                              onClick={() => onVisitSchool && onVisitSchool(s)}
                              className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded text-[10px]"
                              title={`Open ${s.name}`}
                            >
                              {s.school_id} • {s.name.split(' ').slice(0, 2).join(' ')}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Unified School Campus Event Posts Feed */}
      {schoolEventPosts.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <h3 className="text-sm font-black text-amber-300 uppercase tracking-wider">
            🏫 Campus Events Published via School Workspaces ({schoolEventPosts.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schoolEventPosts.map((post) => {
              const sMatch = schoolsDirectory.find((s) => String(s.school_id) === String(post.school_id));
              return (
                <div key={post.id} className="glass-card p-4 rounded-xl space-y-2 border border-slate-800">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-black text-amber-300 uppercase">
                      {sMatch?.name || `School ${post.school_id}`} ({post.school_id})
                    </span>
                    <span className="text-slate-400 font-mono">{new Date(post.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="text-sm font-black text-white">{post.title}</div>
                  <p className="text-xs text-slate-300 line-clamp-3">{post.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
