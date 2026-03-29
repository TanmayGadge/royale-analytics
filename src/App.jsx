import React, { useState } from "react";
import { LayoutDashboard, UserSearch, Shield, Swords } from "lucide-react";
import DeckBuilder from "./components/DeckBuilder";
import PlayerProfile from "./components/PlayerProfile";
import ClanDashboard from "./components/ClanDashboard";
import MatchupPredictor from "./components/MatchupPredictor";

export default function App() {
  // State to track which page is currently active
  const [activeTab, setActiveTab] = useState("profile");

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans selection:bg-blue-500/30">
      
      {/* --- TOP NAVIGATION BAR --- */}
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Logo area */}
            <div className="flex-shrink-0 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                <span className="text-white font-black text-xl">R</span>
              </div>
              <span className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 tracking-wide">
                RoyaleAnalytics
              </span>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-4">
              <button
                onClick={() => setActiveTab("profile")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all duration-200 ${
                  activeTab === "profile"
                    ? "bg-blue-600/10 text-blue-400 border border-blue-500/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
                }`}
              >
                <UserSearch size={18} />
                Player Search
              </button>
              
              <button
                onClick={() => setActiveTab("deck")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all duration-200 ${
                  activeTab === "deck"
                    ? "bg-purple-600/10 text-purple-400 border border-purple-500/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
                }`}
              >
                <LayoutDashboard size={18} />
                Meta Analyzer
              </button>

              <button
             onClick={() => setActiveTab("clan")}
             className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all duration-200 ${
               activeTab === "clan"
                 ? "bg-pink-600/10 text-pink-400 border border-pink-500/30"
                 : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
             }`}
           >
             <Shield size={18} />
             Clan Analytics
           </button>
           
           {/* --- NEW: VS PREDICTOR TAB --- */}
              <button
                onClick={() => setActiveTab("vs")}
                className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg font-bold transition-all duration-200 whitespace-nowrap ${
                  activeTab === "vs"
                    ? "bg-orange-600/10 text-orange-400 border border-orange-500/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Swords size={18} />
                VS Predictor
              </button>

            </div>
            
          </div>
        </div>
      </nav>

      {/* --- MAIN CONTENT RENDERER --- */}
      <main className="flex-1 overflow-x-hidden">
        {activeTab === "profile" && <PlayerProfile />}
        {activeTab === "deck" && <DeckBuilder />}
        {activeTab === "clan" && <ClanDashboard />}
        {activeTab === "vs" && <MatchupPredictor />}
      </main>

    </div>
  );
}