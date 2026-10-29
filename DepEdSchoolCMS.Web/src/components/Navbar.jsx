import React from 'react';

export default function Navbar({ activeTab, setActiveTab }) {
  const navItems = [
    'Home',
    'About',
    'Academics',
    'News & Updates',
    'School Publication',
    'Transparency',
    'Events',
    'Gallery',
    'Contact'
  ];

  return (
    <nav className="bg-blue-950 text-white shadow-inner sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-center md:justify-start space-x-1 py-2">
        {navItems.map((item) => (
          <button
            key={item}
            onClick={() => setActiveTab(item)}
            className={`px-3 py-2 text-xs font-bold uppercase tracking-wider rounded transition ${
              activeTab === item
                ? 'bg-amber-500 text-blue-950 font-black shadow'
                : 'hover:bg-blue-900 text-slate-200'
            }`}
          >
            {item}
          </button>
        ))}
      </div>
    </nav>
  );
}