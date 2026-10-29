import React, { useEffect, useState } from 'react';
import { getAnnouncements, getArticles } from '../services/api';

export default function HomeView({ profile }) {
  const [announcements, setAnnouncements] = useState([]);
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    getAnnouncements().then(setAnnouncements).catch(console.error);
    getArticles().then(setArticles).catch(console.error);
  }, []);

  return (
    <div className="space-y-8 my-6">
      {/* Hero / School Head Message Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="md:col-span-2 space-y-4">
          <span className="bg-blue-100 text-blue-900 text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wide">
            Welcome Message
          </span>
          <h2 className="text-2xl font-bold text-slate-900">
            Committed to Quality, Accessible Education
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            "Welcome to the official portal of {profile?.schoolName || 'our institution'}. We are dedicated to nurturing every learner with academic excellence, strong values, and resilience."
          </p>
          <div className="pt-2 text-xs font-semibold text-slate-700">
            — {profile?.schoolHead || 'School Principal'}, School Head
          </div>
        </div>
        <div className="bg-slate-100 border border-slate-200 rounded p-4 text-center">
          <div className="w-24 h-24 bg-slate-300 rounded-full mx-auto mb-3 flex items-center justify-center text-slate-500 font-bold">
            PHOTO
          </div>
          <span className="text-xs font-bold text-slate-800 uppercase block">Office of the Principal</span>
        </div>
      </section>

      {/* Important Announcements Section */}
      <section className="bg-amber-50 border border-amber-200 rounded-lg p-6 shadow-sm">
        <h3 className="text-sm font-black text-amber-900 uppercase tracking-widest mb-4 flex items-center">
          📢 Important Announcements & Advisories
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {announcements.map((ann) => (
            <div key={ann.id} className="bg-white p-4 rounded border border-amber-200 shadow-sm">
              <h4 className="font-bold text-slate-900 text-sm mb-1">{ann.title}</h4>
              <p className="text-xs text-slate-600">{ann.content}</p>
              <span className="text-[10px] text-slate-400 mt-2 block">
                Posted: {new Date(ann.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Latest News Feed */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-blue-900 uppercase tracking-wide border-b border-slate-200 pb-2">
          Latest School News & Updates
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {articles.map((art) => (
            <div key={art.id} className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="h-40 bg-slate-200 flex items-center justify-center text-slate-400 text-xs font-bold">
                ARTICLE PHOTO
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase bg-blue-50 text-blue-800 px-2 py-0.5 rounded">
                    {art.category}
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm mt-2">{art.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{art.summary}</p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[11px] text-slate-500">
                  <span>By {art.author}</span>
                  <span className="text-blue-900 font-semibold hover:underline cursor-pointer">Read More →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}