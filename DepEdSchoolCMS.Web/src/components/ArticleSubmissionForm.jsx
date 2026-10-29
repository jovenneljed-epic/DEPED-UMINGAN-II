import React, { useState } from 'react';
import { submitArticle } from '../services/api';

export default function ArticleSubmissionForm() {
  const [formData, setFormData] = useState({
    title: '',
    category: 'News',
    authorRole: 'Student Journalist',
    writerName: '',
    content: ''
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await submitArticle(formData);
      setResult(response);
    } catch (err) {
      setError('Failed to process submission via Dify AI moderation service. Ensure backend and Dify are running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm max-w-2xl mx-auto">
      <h3 className="text-lg font-bold text-blue-900 mb-2 uppercase">Submit Student Publication Article</h3>
      <p className="text-xs text-slate-600 mb-4">
        Submissions undergo automated Dify AI grammar analysis and Data Privacy (RA 10173) screening prior to editorial board review.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Article Title</label>
          <input
            type="text"
            required
            className="w-full p-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-900 outline-none"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Enter article title..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category</label>
            <select
              className="w-full p-2 text-sm border border-slate-300 rounded outline-none"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="News">News</option>
              <option value="Feature">Feature</option>
              <option value="Editorial">Editorial</option>
              <option value="Opinion">Opinion</option>
              <option value="Sports">Sports</option>
              <option value="Literary">Literary</option>
              <option value="Science & Technology">Science & Technology</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Writer Name / Pen Name</label>
            <input
              type="text"
              required
              className="w-full p-2 text-sm border border-slate-300 rounded outline-none"
              value={formData.writerName}
              onChange={(e) => setFormData({ ...formData, writerName: e.target.value })}
              placeholder="e.g., Juan Dela Cruz"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Article Content</label>
          <textarea
            required
            rows="6"
            className="w-full p-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-900 outline-none"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Type your article body here..."
          ></textarea>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold py-2 px-4 rounded text-sm transition uppercase tracking-wider"
        >
          {loading ? 'Processing through Dify AI Pipeline...' : 'Submit for AI Moderation & Review'}
        </button>
      </form>

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded text-xs space-y-2">
          <h4 className="font-bold text-emerald-900 uppercase">✅ Submission Processed Successfully</h4>
          <p className="text-slate-700">{result.message}</p>
          <div className="bg-white p-2 border border-emerald-100 rounded font-mono text-[11px] text-slate-600">
            <pre>{JSON.stringify(result.aiAnalysis, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}