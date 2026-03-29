import React, { useState } from "react";
import { Search, Shield, ArrowUpDown, Users, Trophy } from "lucide-react";

export default function ClanDashboard() {
  const [tag, setTag] = useState("");
  const [clanData, setClanData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Sorting State
  const [sortConfig, setSortConfig] = useState({ key: 'rank', direction: 'ascending' });

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!tag) return;
    const cleanTag = tag.replace("#", "");
    setLoading(true); setError(""); setClanData(null);

    try {
      const response = await fetch(`http://localhost:8001/api/clan/${cleanTag}`);
      const data = await response.json();
      if (data.error) setError(data.error);
      else setClanData(data);
    } catch (err) {
      setError("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // The Sorting Logic
  const sortedMembers = React.useMemo(() => {
    if (!clanData) return [];
    let sortableItems = [...clanData.members];
    sortableItems.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'ascending' ? -1 : 1;
      if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'ascending' ? 1 : -1;
      return 0;
    });
    return sortableItems;
  }, [clanData, sortConfig]);

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getRoleColor = (role) => {
    switch(role.toLowerCase()) {
      case 'leader': return 'text-amber-400 border-amber-400/30 bg-amber-400/10';
      case 'co-leader': return 'text-purple-400 border-purple-400/30 bg-purple-400/10';
      case 'elder': return 'text-blue-400 border-blue-400/30 bg-blue-400/10';
      default: return 'text-slate-300 border-slate-700 bg-slate-800/50';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* --- SEARCH BAR --- */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl text-center">
          <h2 className="text-3xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
            Clan War Room
          </h2>
          <form onSubmit={handleSearch} className="max-w-md mx-auto relative">
            <Search className="absolute left-4 top-3.5 text-slate-500" size={20} />
            <input
              type="text"
              placeholder="Enter Clan Tag (e.g. 2CCCP)"
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border-2 border-slate-700 rounded-full py-3 pl-12 pr-32 focus:outline-none focus:border-purple-500 transition-colors uppercase font-bold tracking-wider"
            />
            <button type="submit" disabled={loading} className="absolute right-1.5 top-1.5 bottom-1.5 px-6 bg-purple-600 hover:bg-purple-500 rounded-full font-bold transition-colors">
              {loading ? "..." : "Fetch"}
            </button>
          </form>
          {error && <p className="text-red-400 mt-4 font-bold">{error}</p>}
        </div>

        {/* --- CLAN DASHBOARD --- */}
        {clanData && (
          <div className="space-y-6 animate-fade-in">
            {/* Header Stats */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl">
              <div>
                <h3 className="text-4xl font-black text-white mb-2 flex items-center gap-3">
                  <Shield className="text-purple-500" size={36} /> {clanData.name}
                </h3>
                <p className="text-slate-400 max-w-lg">{clanData.description}</p>
              </div>
              <div className="flex gap-6 text-center">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 min-w-[120px]">
                  <Trophy className="text-yellow-400 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-black">{clanData.score}</p>
                  <p className="text-xs text-slate-500 font-bold uppercase">Score</p>
                </div>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 min-w-[120px]">
                  <Users className="text-blue-400 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-black">{clanData.memberCount}/50</p>
                  <p className="text-xs text-slate-500 font-bold uppercase">Members</p>
                </div>
              </div>
            </div>

            {/* Interactive Roster Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase text-xs font-bold tracking-wider">
                      <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('rank')}>
                        <div className="flex items-center gap-2">Rank <ArrowUpDown size={14} /></div>
                      </th>
                      <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('name')}>
                        <div className="flex items-center gap-2">Player <ArrowUpDown size={14} /></div>
                      </th>
                      <th className="p-4">Role</th>
                      <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('trophies')}>
                        <div className="flex items-center gap-2 justify-end">Trophies <ArrowUpDown size={14} /></div>
                      </th>
                      <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('donations')}>
                        <div className="flex items-center gap-2 justify-end">Donations <ArrowUpDown size={14} /></div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {sortedMembers.map((member) => (
                      <tr key={member.tag} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4 font-black text-slate-500">#{member.rank}</td>
                        <td className="p-4 font-bold text-white text-lg">{member.name}</td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getRoleColor(member.role)}`}>
                            {member.role}
                          </span>
                        </td>
                        <td className="p-4 text-right font-bold text-yellow-400">{member.trophies}</td>
                        <td className="p-4 text-right font-bold text-emerald-400">{member.donations}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}