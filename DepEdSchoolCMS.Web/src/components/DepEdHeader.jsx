import React from 'react';

export default function DepEdHeader({ profile }) {
  return (
    <header className="bg-blue-900 text-white border-b-4 border-amber-400 shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between">
        {/* Republic Seal / Department text */}
        <div className="text-center md:text-left mb-4 md:mb-0">
          <p className="text-xs tracking-widest text-amber-300 font-semibold uppercase">
            Republic of the Philippines
          </p>
          <h1 className="text-sm font-bold tracking-wider uppercase text-slate-100">
            Department of Education
          </h1>
          <p className="text-xs text-slate-300">
            {profile?.region || 'Region I'} | Schools Division Office
          </p>
        </div>

        {/* School Identity */}
        <div className="text-center">
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {profile?.schoolName || 'National High School'}
          </h2>
          <p className="text-xs text-amber-200 uppercase font-medium">
            Official School Website & Information Portal
          </p>
        </div>

        {/* School ID / Badge */}
        <div className="hidden lg:block text-right bg-blue-950 px-4 py-2 rounded border border-blue-800">
          <span className="block text-xs text-slate-400 uppercase">School ID</span>
          <span className="text-sm font-mono font-bold text-amber-300">{profile?.schoolId || '300000'}</span>
        </div>
      </div>
    </header>
  );
}