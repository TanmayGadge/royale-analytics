import React, { useState } from "react";
import { Search, Trophy, Swords, Shield } from "lucide-react";

export default function PlayerProfile() {
  const [tag, setTag] = useState("");
  const [playerData, setPlayerData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!tag) return;

    // Remove the '#' if the user accidentally pastes it in
    const cleanTag = tag.replace("#", "");

    setLoading(true);
    setError("");
    setPlayerData(null);

    try {
      const response = await fetch(`http://localhost:8001/api/player/${cleanTag}`);
      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setPlayerData(data);
      }
    } catch (err) {
      setError("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* --- SEARCH SECTION --- */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl text-center">
          <h2 className="text-3xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
            Live Player Search
          </h2>
          <form onSubmit={handleSearch} className="max-w-md mx-auto relative">
            <Search className="absolute left-4 top-3.5 text-slate-500" size={20} />
            <input
              type="text"
              placeholder="Enter Player Tag (e.g. 9PN9U9)"
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border-2 border-slate-700 rounded-full py-3 pl-12 pr-32 focus:outline-none focus:border-blue-500 transition-colors uppercase font-bold tracking-wider"
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-6 bg-blue-600 hover:bg-blue-500 rounded-full font-bold transition-colors"
            >
              {loading ? "..." : "Fetch"}
            </button>
          </form>
          {error && <p className="text-red-400 mt-4 font-bold">{error}</p>}
        </div>

        {/* --- RESULTS DASHBOARD --- */}
        {playerData && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl animate-fade-in">
            <div className="flex justify-between items-center mb-8 pb-8 border-b border-slate-800">
              <div>
                <h3 className="text-4xl font-black text-white mb-2">{playerData.name}</h3>
                <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-md font-mono text-sm tracking-widest border border-slate-700">
                  {playerData.tag}
                </span>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 justify-end text-emerald-400 mb-1">
                  <Shield size={20} />
                  <span className="font-bold text-lg">{playerData.clan}</span>
                </div>
                <p className="text-slate-500 font-bold">{playerData.arena}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Stat Card 1 */}
              <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 flex flex-col items-center justify-center">
                <Trophy className="text-yellow-400 mb-3" size={32} />
                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Current Trophies</p>
                <p className="text-3xl font-black text-white">{playerData.trophies}</p>
                <p className="text-xs text-slate-500 mt-2">Best: {playerData.bestTrophies}</p>
              </div>

              {/* Stat Card 2 */}
              <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 flex flex-col items-center justify-center">
                <Swords className="text-blue-400 mb-3" size={32} />
                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Total Wins</p>
                <p className="text-3xl font-black text-white">{playerData.wins}</p>
              </div>

              {/* Stat Card 3 */}
              <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center font-bold mb-3">L</div>
                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Total Losses</p>
                <p className="text-3xl font-black text-white">{playerData.losses}</p>
              </div>
            </div>
            
            {/* Win Rate Bar */}
            <div className="mt-8 pt-8 border-t border-slate-800">
              <div className="flex justify-between text-sm font-bold mb-2">
                <span className="text-blue-400">Wins</span>
                <span className="text-slate-300">
                  Win Rate: {((playerData.wins / (playerData.wins + playerData.losses)) * 100).toFixed(1)}%
                </span>
                <span className="text-red-400">Losses</span>
              </div>
              <div className="w-full h-4 bg-red-500/20 rounded-full overflow-hidden flex">
                <div 
                  className="h-full bg-blue-500" 
                  style={{ width: `${(playerData.wins / (playerData.wins + playerData.losses)) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* --- NEW: CURRENT DECK & BATTLE LOG --- */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8 border-t border-slate-800 pt-8">
              
              {/* Left Column: Current Deck */}
              <div>
                <h4 className="text-xl font-bold text-slate-200 mb-4 flex items-center gap-2">
                  <div className="w-2 h-6 bg-purple-500 rounded-full" /> Current Deck
                </h4>
                <div className="grid grid-cols-4 gap-2 bg-slate-950 p-4 rounded-xl border border-slate-800">
                  {playerData.currentDeck.map((card, index) => (
                    <div key={index} className="relative group">
                      <img 
                        src={card.iconUrls.medium} 
                        alt={card.name} 
                        className="w-full h-auto drop-shadow-lg transition-transform hover:scale-110 cursor-pointer"
                      />
                      <div className="absolute bottom-0 right-1 bg-purple-600/90 text-white text-[10px] px-1.5 rounded-sm font-bold shadow-md">
                        {card.elixirCost}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Battle Log */}
              <div>
                <h4 className="text-xl font-bold text-slate-200 mb-4 flex items-center gap-2">
                  <div className="w-2 h-6 bg-blue-500 rounded-full" /> Recent Battles
                </h4>
                <div className="space-y-3">
                  {playerData.battleLog && playerData.battleLog.length > 0 ? (
                    playerData.battleLog.map((match, index) => (
                      <div 
                        key={index} 
                        className={`flex items-center justify-between p-3 rounded-xl border ${
                          match.outcome === 'Victory' 
                            ? 'bg-emerald-500/10 border-emerald-500/20' 
                            : match.outcome === 'Defeat'
                            ? 'bg-red-500/10 border-red-500/20'
                            : 'bg-slate-800/50 border-slate-700'
                        }`}
                      >
                        <div>
                          <p className={`font-bold text-lg ${
                            match.outcome === 'Victory' ? 'text-emerald-400' : match.outcome === 'Defeat' ? 'text-red-400' : 'text-slate-400'
                          }`}>
                            {match.outcome}
                          </p>
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{match.mode}</p>
                        </div>

                        <div className="text-right">
                          <p className="font-bold text-slate-200 flex items-center gap-2 justify-end">
                            <span className="text-blue-400">{match.teamCrowns}</span>
                            <span className="text-slate-600">-</span>
                            <span className="text-red-400">{match.opponentCrowns}</span>
                          </p>
                          <p className="text-xs text-slate-500">vs {match.opponentName}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 text-sm bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                      No recent battles found.
                    </p>
                  )}
                </div>
              </div>
              
            </div>

          </div>
        )}
      </div>
    </div>
  );
}