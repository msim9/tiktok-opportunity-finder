
import React, { useState, useEffect } from 'react';
import { CreatorLead, Category, SearchState, Platform } from './types';
import { findCreators } from './services/geminiService';

const CATEGORIES: { name: Category; icon: string }[] = [
  { name: 'Food & Cooking', icon: '🍳' },
  { name: 'Traveling', icon: '✈️' },
  { name: 'Lifestyle', icon: '✨' },
  { name: 'Fashion & Beauty', icon: '💄' },
  { name: 'Technology', icon: '💻' },
  { name: 'Entertainment', icon: '🍿' },
  { name: 'Education', icon: '📚' },
  { name: 'Fitness & Health', icon: '💪' },
  { name: 'Sports', icon: '🏀' },
  { name: 'Music', icon: '🎵' },
  { name: 'Dance', icon: '💃' },
  { name: 'Comedy', icon: '😂' },
  { name: 'Gaming', icon: '🎮' },
  { name: 'Business & Entrepreneurship', icon: '💼' },
  { name: 'Motivation & Self-Improvement', icon: '🌱' },
  { name: 'Reviews & Unboxing', icon: '📦' },
  { name: 'Art & Creativity', icon: '🎨' },
  { name: 'Photography & Videography', icon: '📸' },
  { name: 'DIY & Crafts', icon: '🛠️' },
  { name: 'Parenting & Family', icon: '👨‍👩‍👧' },
  { name: 'Pets & Animals', icon: '🐾' },
  { name: 'Science & Knowledge', icon: '🧪' },
  { name: 'News & Commentary', icon: '📰' },
];

const COUNTRIES = [
  'Global', 'USA', 'UK', 'Canada', 'Australia', 'Pakistan', 
  'Germany', 'France', 'Brazil', 'UAE', 'Saudi Arabia', 
  'India', 'Japan', 'South Korea', 'Italy', 'Spain'
];

const PLATFORMS: { name: Platform; icon: string; color: string }[] = [
  { name: 'TikTok', icon: '📱', color: 'bg-black' },
  { name: 'YouTube', icon: '🎥', color: 'bg-red-600' },
  { name: 'Instagram', icon: '📸', color: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600' },
];

const STORAGE_KEY = 'tiktok_scout_blacklist_v7';

const App: React.FC = () => {
  const [state, setState] = useState<SearchState>({
    results: [],
    history: [], 
    sources: [],
    isSearching: false,
    selectedCategories: ['Food & Cooking'],
    limit: 10,
    selectedCountry: 'Global',
    selectedPlatforms: ['TikTok'],
    customKeyword: ''
  });

  const [loadingMsg, setLoadingMsg] = useState("Initializing Audit...");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setState(prev => ({ ...prev, history: parsed }));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
  }, [state.history]);

  // Dynamic loading messages to show the app is working
  useEffect(() => {
    if (state.isSearching) {
      const messages = [
        "Performing LIVE Google Search (March 2026)...",
        "Verifying follower counts against current snippets...",
        "Checking for activity in the last 7 days...",
        "Scanning for Facebook profiles to reject...",
        "Validating profile URLs for TikTok/YT/IG...",
        "Filtering out inactive or low-follower accounts...",
        "Finalizing verified 2026 creator list..."
      ];
      let i = 0;
      const interval = setInterval(() => {
        setLoadingMsg(messages[i % messages.length]);
        i++;
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [state.isSearching]);

  const toggleCategory = (cat: Category) => {
    setState(prev => {
      const isSelected = prev.selectedCategories.includes(cat);
      if (isSelected && prev.selectedCategories.length === 1 && !prev.customKeyword) return prev;
      return {
        ...prev,
        customKeyword: '', // Clear custom keyword if selecting a category
        selectedCategories: isSelected 
          ? prev.selectedCategories.filter(c => c !== cat)
          : [...prev.selectedCategories, cat]
      };
    });
  };

  const selectOnly = (cat: Category) => {
    setState(prev => ({ ...prev, selectedCategories: [cat], customKeyword: '' }));
  };

  const selectAll = () => setState(prev => ({ ...prev, selectedCategories: CATEGORIES.map(c => c.name), customKeyword: '' }));

  const handleCustomKeywordChange = (val: string) => {
    setState(prev => ({
      ...prev,
      customKeyword: val,
      selectedCategories: val ? [] : prev.selectedCategories
    }));
  };
  
  const handleSearch = async () => {
    if (state.isSearching) return;
    
    setState(prev => ({ ...prev, isSearching: true, results: [] }));
    setLoadingMsg("Starting Deep Google Audit...");
    const excluded = state.history.map(h => h.username);
    
    try {
      const { creators, sources } = await findCreators(
        state.selectedCategories, 
        excluded, 
        state.limit, 
        state.selectedCountry,
        state.selectedPlatforms,
        state.customKeyword
      );
      
      if (creators.length === 0) {
        alert("No verified 50k+ active accounts found for this niche right now. Try selecting more categories or platforms.");
      }

      const filteredNewOnes = creators.filter(c => !state.history.some(h => h.id === c.id));
      
      setState(prev => ({ 
        ...prev, 
        results: filteredNewOnes, 
        history: [...prev.history, ...filteredNewOnes],
        sources, 
        isSearching: false 
      }));
    } catch (error) {
      console.error(error);
      alert("The search engine is under heavy load or timed out. Please refresh and try in a minute.");
      setState(prev => ({ ...prev, isSearching: false }));
    }
  };

  const blacklistCreator = (id: string) => {
    setState(prev => ({
      ...prev,
      results: prev.results.filter(r => r.id !== id),
    }));
  };

  const downloadCSV = () => {
    if (state.history.length === 0) return;
    const headers = ['Platform', 'Username', 'Profile URL', 'Followers', 'Category', 'Location', 'Audit Evidence'];
    const rows = state.history.map(c => [
      c.platform, c.username, c.profileUrl, c.followerCount, c.category, c.location, `"${c.verificationNote}"`
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `tiktok_verified_leads_${Date.now()}.csv`;
    link.click();
  };

  const resetDatabase = () => {
    if (confirm("Reset audit history? All previously skipped accounts will be re-scanned.")) {
      setState(prev => ({ ...prev, history: [], results: [] }));
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const togglePlatform = (platform: Platform) => {
    setState(prev => {
      const isSelected = prev.selectedPlatforms.includes(platform);
      if (isSelected && prev.selectedPlatforms.length === 1) return prev;
      return {
        ...prev,
        selectedPlatforms: isSelected 
          ? prev.selectedPlatforms.filter(p => p !== platform)
          : [...prev.selectedPlatforms, platform]
      };
    });
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col fixed inset-y-0 z-20 shadow-2xl">
        <div className="p-8 border-b border-slate-100 bg-slate-950 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter">VIRAL SCOUT</h1>
              <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest mt-1">Real-Time Audit v8</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          <section>
            <div className="mb-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Custom Search</p>
              <div className="relative">
                <input 
                  type="text"
                  placeholder="Enter custom keyword..."
                  value={state.customKeyword}
                  onChange={(e) => handleCustomKeywordChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold py-3 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-300"
                />
                {state.customKeyword && (
                  <button 
                    onClick={() => handleCustomKeywordChange('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                )}
              </div>
              <p className="text-[9px] text-slate-400 mt-2 italic">"Using a keyword will uncheck all niches below."</p>
            </div>

            <div className="flex justify-between items-center mb-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Niches</p>
              <button onClick={selectAll} className="text-[10px] text-indigo-600 font-bold hover:underline">Select All</button>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {CATEGORIES.map((cat) => (
                <div key={cat.name} className="flex gap-1">
                  <button
                    onClick={() => toggleCategory(cat.name)}
                    className={`flex-1 flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                      state.selectedCategories.includes(cat.name)
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-100'
                        : 'text-slate-500 hover:bg-slate-50 border-transparent'
                    }`}
                  >
                    <span className="truncate">{cat.icon} {cat.name}</span>
                  </button>
                  <button 
                    onClick={() => selectOnly(cat.name)}
                    className="px-2 py-2.5 rounded-xl text-[9px] font-black bg-slate-100 text-slate-400 hover:bg-slate-200"
                  >
                    ONLY
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-slate-900 rounded-2xl p-5 text-white shadow-xl">
             <div className="flex justify-between items-center mb-4">
               <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Audit Settings</h3>
               <button onClick={resetDatabase} className="text-[9px] text-rose-500 font-bold underline">Reset</button>
             </div>
             <div className="space-y-4">
               <div>
                 <div className="flex justify-between text-[11px] font-bold mb-2">
                   <span className="text-slate-400 uppercase tracking-tighter">Target Region</span>
                   <span className="text-indigo-400">{state.selectedCountry}</span>
                 </div>
                 <select 
                   value={state.selectedCountry}
                   onChange={(e) => setState(prev => ({ ...prev, selectedCountry: e.target.value }))}
                   className="w-full bg-slate-800 border border-slate-700 text-white text-xs font-bold py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
                 >
                   {COUNTRIES.map(country => (
                     <option key={country} value={country}>{country}</option>
                   ))}
                 </select>
               </div>
               <div>
                 <div className="flex justify-between text-[11px] font-bold mb-2">
                   <span className="text-slate-400 uppercase tracking-tighter">Leads per search</span>
                   <span className="text-indigo-400">{state.limit}</span>
                 </div>
                 <input 
                   type="range" 
                   min="1" 
                   max="100" 
                   value={state.limit} 
                   onChange={(e) => setState(prev => ({ ...prev, limit: parseInt(e.target.value) }))}
                   className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                 />
                 <div className="flex justify-between text-[8px] text-slate-500 mt-1 font-black">
                   <span>1</span>
                   <span>50</span>
                   <span>100</span>
                 </div>
               </div>
               <div className="flex justify-between text-[11px] font-bold">
                 <span className="text-slate-400">Followers</span>
                 <span className="text-emerald-400">50k to 10M+</span>
               </div>
               <div className="flex justify-between text-[11px] font-bold">
                 <span className="text-slate-400">Active Since</span>
                 <span className="text-emerald-400">Last 7 Days</span>
               </div>
               <div className="flex justify-between text-[11px] font-bold">
                 <span className="text-slate-400">Facebook</span>
                 <span className="text-rose-500">Zero Allowed</span>
               </div>
               <div className="pt-2 border-t border-slate-800">
                 <p className="text-[9px] text-slate-400 italic">"Google Search results are audited live for data verification."</p>
               </div>
             </div>
          </section>
        </div>

        <div className="p-6 border-t border-slate-100 bg-white">
          <button
            onClick={handleSearch}
            disabled={state.isSearching}
            className="w-full bg-slate-950 hover:bg-black text-white py-5 rounded-2xl font-black text-sm tracking-widest uppercase transition-all shadow-2xl disabled:opacity-50 flex flex-col items-center justify-center"
          >
            {state.isSearching ? (
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-slate-600 border-t-white rounded-full animate-spin"></div>
                <span>AUDITING...</span>
              </div>
            ) : (
              <span>FIND {state.limit} VERIFIED LEADS</span>
            )}
          </button>
          {!state.customKeyword && state.selectedCategories.length === 0 && (
            <p className="text-[10px] text-rose-500 font-bold text-center mt-2 animate-pulse">Select a niche or enter a keyword</p>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-80 p-10 lg:p-16">
        {/* Platform Selection Bar */}
        <div className="mb-10 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100 mr-2 whitespace-nowrap">
            Target Platforms
          </div>
          <div className="flex gap-2">
            {PLATFORMS.map(platform => (
              <button
                key={platform.name}
                onClick={() => togglePlatform(platform.name)}
                className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
                  state.selectedPlatforms.includes(platform.name)
                    ? `${platform.color} text-white shadow-lg`
                    : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                }`}
              >
                <span>{platform.icon}</span>
                <span>{platform.name}</span>
              </button>
            ))}
          </div>
        </div>

        <header className="mb-12 flex items-center justify-between">
          <div>
            <h2 className="text-5xl font-black text-slate-900 tracking-tighter mb-2 italic">Active <span className="text-indigo-600">Inventory</span></h2>
            <p className="text-slate-400 font-semibold text-lg">
              Targeting <span className="text-emerald-600 font-bold">50k+ Followers</span> who posted within the last week.
            </p>
          </div>
          <button 
            onClick={downloadCSV}
            disabled={state.history.length === 0}
            className="flex items-center gap-3 px-8 py-4 bg-white border-2 border-slate-900 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-lg"
          >
            📥 Export Master Sheet
          </button>
        </header>

        {state.isSearching ? (
          <div className="flex flex-col items-center justify-center py-40 text-center animate-fade-in">
             <div className="w-24 h-24 border-8 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-10"></div>
             <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tight uppercase">{loadingMsg}</h3>
             <p className="text-slate-500 max-w-lg text-lg font-medium leading-relaxed">
               {state.limit > 20 && (
                 <span className="text-indigo-600 font-bold block mb-2">
                   Finding {state.limit} verified leads... This may take up to 2 minutes for deep auditing.
                 </span>
               )}
               This can take some time as we perform <span className="text-indigo-600 font-bold">multiple Google Searches</span> to verify data live.<br/>
               <span className="text-rose-600 font-bold underline">Rejecting low-follower and inactive accounts.</span>
             </p>
          </div>
        ) : state.results.length > 0 ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-10">
            {state.results.map((creator, idx) => (
              <div key={creator.id} className="bg-white rounded-[3rem] border border-slate-200 p-8 shadow-sm hover:shadow-2xl transition-all relative group overflow-hidden animate-fade-in" style={{ animationDelay: `${idx * 50}ms` }}>
                <div className={`absolute top-0 right-0 px-6 py-2 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-bl-[2rem] shadow-lg flex items-center gap-2 ${
                  creator.platform === 'TikTok' ? 'bg-black' : 
                  creator.platform === 'YouTube' ? 'bg-red-600' : 
                  'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600'
                }`}>
                  <span>{PLATFORMS.find(p => p.name === creator.platform)?.icon}</span>
                  <span>{creator.platform}</span>
                </div>
                
                <div className="flex items-center gap-5 mb-8">
                  <div className="w-20 h-20 bg-slate-950 rounded-[2rem] flex items-center justify-center text-4xl shadow-xl transform group-hover:scale-110 transition-transform">
                    {CATEGORIES.find(c => c.name === creator.category)?.icon || '👤'}
                  </div>
                  <div className="truncate">
                    <h4 className="text-2xl font-black text-slate-900 tracking-tighter leading-none truncate">@{creator.username}</h4>
                    <p className="text-[11px] font-black text-indigo-600 uppercase mt-3 tracking-widest">{creator.category}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5 mb-6">
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Live Followers</div>
                    <div className="text-xl font-black text-slate-900">{creator.followerCount}</div>
                  </div>
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Region</div>
                    <div className="text-xl font-black text-slate-900">{creator.location}</div>
                  </div>
                </div>

                <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100 mb-6 border-dashed">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-emerald-700 font-black text-[10px] uppercase tracking-widest">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
                      Activity Check
                    </div>
                    <span className="text-[8px] font-black text-white bg-emerald-600 px-2 py-0.5 rounded-full">VERIFIED</span>
                  </div>
                  <p className="text-xs font-bold text-slate-700 leading-relaxed italic">
                    "{creator.verificationNote}"
                  </p>
                </div>

                <div className="flex gap-4">
                  <a href={creator.profileUrl} target="_blank" className="flex-1 py-5 bg-slate-950 text-white rounded-[1.5rem] text-[10px] font-black text-center uppercase tracking-widest hover:bg-black transition-all shadow-xl">
                    Open Official Profile
                  </a>
                  <button onClick={() => blacklistCreator(creator.id)} className="px-6 bg-rose-50 text-rose-600 border border-rose-100 rounded-[1.5rem] hover:bg-rose-600 hover:text-white transition-all shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[5rem] border-8 border-dashed border-slate-100 p-32 text-center animate-fade-in">
            <div className="relative inline-block mb-10">
              <span className="text-9xl block grayscale">📈</span>
              <div className="absolute -top-4 -right-4 w-14 h-14 bg-indigo-600 rounded-full flex items-center justify-center text-white font-black text-lg shadow-xl animate-bounce">7d</div>
            </div>
            <h3 className="text-4xl font-black text-slate-900 mb-6 tracking-tighter italic uppercase">Auditing Live Creator Data</h3>
            <p className="text-slate-500 max-w-xl mx-auto mb-12 text-xl font-medium leading-relaxed">
              Find creators with <span className="text-emerald-600 font-bold">50,000 to 10M+ Followers</span> who are posting right now. <br/>
              Every result is cross-checked against <span className="text-rose-600 font-bold underline decoration-wavy">Google Page One</span> for Facebook presence.
            </p>
            <div className="flex flex-wrap justify-center gap-6">
              <div className="inline-flex items-center gap-4 px-8 py-4 bg-emerald-50 text-emerald-600 rounded-2xl text-[12px] font-black uppercase tracking-widest border-2 border-emerald-100 shadow-sm">
                Min. Followers: 50,000
              </div>
              <div className="inline-flex items-center gap-4 px-8 py-4 bg-indigo-50 text-indigo-600 rounded-2xl text-[12px] font-black uppercase tracking-widest border-2 border-indigo-100 shadow-sm">
                Activity: Last 7 Days
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
