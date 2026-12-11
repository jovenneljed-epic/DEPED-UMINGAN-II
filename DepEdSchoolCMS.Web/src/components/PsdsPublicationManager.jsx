import React, { useMemo, useRef, useState } from 'react';
import {
  PUBLICATION_STARTER_TEMPLATES,
  PUBLICATION_TYPES,
  getPublicationAttachmentInfo,
  parsePublicationDescription,
  serializePublicationDescription
} from '../utils/publicationUtils';

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function PsdsPublicationManager({
  psdsName = 'Dr. Ruby Almonte Balignasay, PSDS',
  districtFeed = [],
  onSavePublication,
  onDeletePublication,
  onViewPublicPublications,
  showToast
}) {
  const formTopRef = useRef(null);

  const buildEmptyForm = () => ({
    id: null,
    pubType: 'Action Research',
    title: '',
    author: psdsName || 'Dr. Ruby Almonte Balignasay, PSDS',
    coAuthors: '',
    issueRef: '',
    publishDate: todayIso(),
    tagsText: '',
    summary: '',
    fileUrl: '',
    fileLabel: ''
  });

  const [form, setForm] = useState(buildEmptyForm);
  const [attachMode, setAttachMode] = useState('pdf'); // 'pdf' | 'image' | 'link'
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [scopeTab, setScopeTab] = useState('psds'); // 'psds' | 'all'

  // Extract publication items cleanly
  const allPublications = useMemo(() => {
    return (districtFeed || [])
      .filter((p) => String(p.module_type || '').toLowerCase() === 'publications')
      .map((post) => ({
        post,
        meta: parsePublicationDescription(post.description, post),
        attachment: getPublicationAttachmentInfo(post.file_url)
      }))
      .sort(
        (a, b) =>
          String(b.meta.publishDate || b.post.created_at || '').localeCompare(
            String(a.meta.publishDate || a.post.created_at || '')
          )
      );
  }, [districtFeed]);

  const psdsPublications = useMemo(
    () => allPublications.filter((x) => String(x.post.school_id || '').toUpperCase() === 'DISTRICT'),
    [allPublications]
  );

  const visiblePublications = useMemo(() => {
    const base = scopeTab === 'psds' ? psdsPublications : allPublications;
    const q = searchQuery.trim().toLowerCase();
    return base.filter(({ post, meta }) => {
      if (filterType !== 'ALL' && meta.pubType !== filterType) return false;
      if (!q) return true;
      const hay = `${post.title} ${meta.summary} ${meta.author} ${meta.coAuthors} ${meta.issueRef} ${meta.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [scopeTab, psdsPublications, allPublications, searchQuery, filterType]);

  const handleApplyStarter = (tpl) => {
    setForm((prev) => ({
      ...prev,
      pubType: tpl.pubType,
      issueRef: prev.issueRef || tpl.issueRef,
      tagsText: prev.tagsText || tpl.tags,
      title: prev.title ? prev.title : tpl.titlePrefix,
      summary: prev.summary ? prev.summary : tpl.summaryTemplate
    }));
    if (showToast) showToast(`Applied ${tpl.label} starter template!`, 'success');
  };

  const handleFileUpload = (file, mode) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      if (showToast) showToast('File exceeds 8 MB limit. Please upload a smaller PDF/image or paste a link.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({
        ...prev,
        fileUrl: String(reader.result || ''),
        fileLabel: `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`
      }));
      setAttachMode(mode);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      if (showToast) showToast('Please enter a Publication Title / Headline.', 'error');
      return;
    }
    setSaving(true);
    try {
      const serializedDesc = serializePublicationDescription({
        pubType: form.pubType,
        author: form.author || psdsName,
        coAuthors: form.coAuthors,
        issueRef: form.issueRef,
        publishDate: form.publishDate || todayIso(),
        tags: form.tagsText,
        summary: form.summary
      });

      await onSavePublication({
        id: form.id,
        title: form.title.trim(),
        description: serializedDesc,
        fileUrl: form.fileUrl
      });

      setForm(buildEmptyForm());
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = ({ post, meta, attachment }) => {
    setForm({
      id: post.id,
      pubType: meta.pubType || 'Action Research',
      title: post.title || '',
      author: meta.author || psdsName,
      coAuthors: meta.coAuthors || '',
      issueRef: meta.issueRef || '',
      publishDate: meta.publishDate || todayIso(),
      tagsText: (meta.tags || []).join(', '),
      summary: meta.summary || '',
      fileUrl: post.file_url || '',
      fileLabel: attachment.kind === 'link' ? post.file_url : attachment.kind !== 'none' ? 'Existing Attached File' : ''
    });
    if (attachment.kind === 'image') setAttachMode('image');
    else if (attachment.kind === 'link') setAttachMode('link');
    else setAttachMode('pdf');
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const previewAttachment = getPublicationAttachmentInfo(form.fileUrl);

  return (
    <div ref={formTopRef} className="glass-panel p-6 md:p-8 rounded-2xl border-t-4 border-t-emerald-500 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="bg-emerald-500/15 text-emerald-300 text-[10px] font-black px-2.5 py-1 rounded uppercase border border-emerald-500/30">
            📚 PSDS Publication Studio
          </span>
          <h3 className="text-lg font-black text-white mt-1.5">
            Create &amp; Update PSDS Publications
          </h3>
          <p className="text-xs text-slate-400">
            Publish research papers, action research, district journals, policy briefs, and monographs directly to the public <strong>Publications</strong> feed.
          </p>
        </div>
        {onViewPublicPublications && (
          <button
            type="button"
            onClick={onViewPublicPublications}
            className="px-3.5 py-2 rounded-xl text-xs font-black uppercase bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 transition self-start md:self-auto whitespace-nowrap"
          >
            🌐 View Public Publications Tab
          </button>
        )}
      </div>

      {/* Quick Starter Templates */}
      {!form.id && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-2">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            ⚡ 1-Click Publication Starter Templates
          </div>
          <div className="flex flex-wrap gap-2">
            {PUBLICATION_STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyStarter(tpl)}
                className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-emerald-500/20 text-slate-200 hover:text-emerald-200 border border-slate-700 hover:border-emerald-500/40 transition"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composer / Update Form */}
      <form
        onSubmit={handleSubmit}
        className={`space-y-4 p-4 sm:p-5 rounded-xl border transition ${
          form.id
            ? 'bg-amber-950/20 border-amber-500/40'
            : 'bg-slate-900/60 border-slate-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-xs font-black text-emerald-300 uppercase tracking-wider">
            {form.id ? '✏️ Editing Existing PSDS Publication' : '➕ Create New PSDS Publication'}
          </h5>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(buildEmptyForm())}
              className="text-[11px] font-bold text-amber-300 hover:text-white underline"
            >
              ✕ Cancel Edit &amp; Start Fresh
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Publication Type
            </label>
            <select
              value={form.pubType}
              onChange={(e) => setForm({ ...form, pubType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-semibold outline-none focus:border-emerald-400"
            >
              {PUBLICATION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Publication Title / Headline *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Digital Leadership & AI-Ready Classrooms Across Umingan District II..."
              className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-bold outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Lead Author
            </label>
            <input
              type="text"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-amber-200 font-semibold outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Co-Authors (Optional)
            </label>
            <input
              type="text"
              value={form.coAuthors}
              onChange={(e) => setForm({ ...form, coAuthors: e.target.value })}
              placeholder="e.g., Dr. A. De Guzman"
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Volume / Issue / Ref. No.
            </label>
            <input
              type="text"
              value={form.issueRef}
              onChange={(e) => setForm({ ...form, issueRef: e.target.value })}
              placeholder="e.g., Vol. 2, Issue 1"
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              Publication Date
            </label>
            <input
              type="date"
              value={form.publishDate}
              onChange={(e) => setForm({ ...form, publishDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
            Keywords / Tags (comma-separated)
          </label>
          <input
            type="text"
            value={form.tagsText}
            onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
            placeholder="e.g., Literacy, Digital Classroom, DepEd Order, Umingan II"
            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">
              Abstract / Executive Summary / Publication Content
            </label>
            <span className="text-[10px] text-slate-500">
              {form.summary.trim() ? `${form.summary.trim().split(/\s+/).length} words` : '0 words'}
            </span>
          </div>
          <textarea
            rows={4}
            required
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="Write the abstract, full brief, key findings, or supervisory publication summary..."
            className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none focus:border-emerald-400 leading-relaxed"
          />
        </div>

        {/* Attachment Selector */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Attach Full Manuscript (PDF/DOCX), Cover Image, or Journal Link
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'pdf', label: '📄 PDF / Document' },
                { id: 'image', label: '📷 Cover Photo' },
                { id: 'link', label: '🔗 External Link / DOI' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAttachMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    attachMode === m.id
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {attachMode === 'pdf' && (
            <input
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip"
              onChange={(e) => handleFileUpload(e.target.files?.[0], 'pdf')}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-slate-200 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-400 file:text-slate-950 cursor-pointer"
            />
          )}

          {attachMode === 'image' && (
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileUpload(e.target.files?.[0], 'image')}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-slate-200 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer"
            />
          )}

          {attachMode === 'link' && (
            <input
              type="url"
              value={form.fileUrl.startsWith('data:') ? '' : form.fileUrl}
              onChange={(e) => setForm({ ...form, fileUrl: e.target.value, fileLabel: e.target.value })}
              placeholder="https://drive.google.com/... or https://doi.org/..."
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-blue-300 outline-none"
            />
          )}

          {previewAttachment.kind !== 'none' && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-lg border border-slate-700">
              <div className="flex items-center gap-3 min-w-0">
                {previewAttachment.kind === 'image' ? (
                  <img
                    src={previewAttachment.url}
                    alt="Cover preview"
                    className="w-12 h-12 rounded-lg object-cover border border-slate-600"
                  />
                ) : (
                  <span className="text-lg">{previewAttachment.kind === 'document' ? '📄' : '🔗'}</span>
                )}
                <div className="text-[11px] text-emerald-300 font-semibold truncate">
                  {form.fileLabel || (previewAttachment.kind === 'link' ? previewAttachment.url : 'Attachment Ready')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, fileUrl: '', fileLabel: '' })}
                className="text-[11px] font-bold text-rose-400 hover:text-rose-200 px-2 py-1"
              >
                ✕ Clear Attachment
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider shadow-lg transition transform active:scale-95"
          >
            {saving
              ? 'Saving Publication...'
              : form.id
                ? 'Save Updated Publication 💾'
                : 'Publish PSDS Publication 🚀'}
          </button>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(buildEmptyForm())}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 px-4 rounded-xl text-xs transition"
            >
              Discard Changes
            </button>
          )}
        </div>
      </form>

      {/* Existing Publications Library */}
      <div className="space-y-3 pt-2 border-t border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setScopeTab('psds')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase border transition ${
                scopeTab === 'psds'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              PSDS Publications ({psdsPublications.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeTab('all')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase border transition ${
                scopeTab === 'all'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              All District &amp; School Publications ({allPublications.length})
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, author, tag..."
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-400"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none"
            >
              <option value="ALL">All Types</option>
              {PUBLICATION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.id}</option>
              ))}
            </select>
          </div>
        </div>

        {visiblePublications.length === 0 ? (
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400 italic">
            No publications found for this filter. Use the form above or click a 1-click starter template to create the first PSDS publication!
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visiblePublications.map(({ post, meta, attachment }) => {
              const isPsdsOwned = String(post.school_id || '').toUpperCase() === 'DISTRICT';
              return (
                <div
                  key={post.id}
                  className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="bg-emerald-500/15 text-emerald-300 text-[9px] font-black px-2 py-0.5 rounded uppercase border border-emerald-500/30">
                          {meta.pubType}
                        </span>
                        <span className="bg-slate-800 text-amber-300 text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                          {isPsdsOwned ? 'PSDS / DISTRICT' : `School ${post.school_id}`}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {meta.publishDate || (post.created_at ? new Date(post.created_at).toLocaleDateString() : '')}
                      </span>
                    </div>

                    <h6 className="font-black text-white text-sm leading-snug">{post.title}</h6>

                    {(meta.author || meta.issueRef) && (
                      <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5">
                        {meta.author && <span>✍️ {meta.author}{meta.coAuthors ? `, ${meta.coAuthors}` : ''}</span>}
                        {meta.issueRef && <span className="text-amber-300/90">🔖 {meta.issueRef}</span>}
                      </div>
                    )}

                    {meta.summary && (
                      <p className="text-[11px] text-slate-300 whitespace-pre-line line-clamp-3">
                        {meta.summary}
                      </p>
                    )}

                    {attachment.kind === 'image' && (
                      <img
                        src={attachment.url}
                        alt={post.title}
                        className="h-32 w-full object-cover rounded-lg border border-slate-700"
                      />
                    )}
                    {attachment.kind !== 'none' && attachment.kind !== 'image' && (
                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noreferrer"
                        download={attachment.url.startsWith('data:') ? `${post.title.replace(/[^a-z0-9]/gi, '_')}.pdf` : undefined}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-300 hover:text-blue-200 underline"
                      >
                        <span>{attachment.kind === 'document' ? '📥 Open / Download Publication File' : '🔗 Open External Publication Link'}</span>
                      </a>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {(meta.tags || []).slice(0, 3).map((tag) => (
                        <span key={tag} className="text-[9px] bg-slate-950 text-slate-400 border border-slate-800 px-1.5 py-0.5 rounded">
                          #{tag}
                        </span>
                      ))}
                    </div>
                    {isPsdsOwned && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit({ post, meta, attachment })}
                          className="bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/30 font-bold px-2.5 py-1 rounded-lg text-[10px] transition"
                        >
                          ✏️ Edit / Update
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePublication && onDeletePublication(post)}
                          className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 font-bold px-2.5 py-1 rounded-lg text-[10px] transition"
                        >
                          🗑️ Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
