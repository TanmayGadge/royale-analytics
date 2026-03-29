import React, { useState } from "react";
import { Swords, Zap } from "lucide-react";

export default function MatchupPredictor() {
  const [tag1, setTag1] = useState("");
  const [tag2, setTag2] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSimulate = async (e) => {
    e.preventDefault();
    if (!tag1 || !tag2) return;
    
    setLoading(true); setError(""); setResult(null);

    try {
      const clean1 = tag1.replace("#", "");
      const clean2 = tag2.replace("#", "");
      const response = await fetch(`http://localhost:8001/api/compare/${clean1}/${clean2}`);
      const data = await response.json();
      
      if (data.error) setError(data.error);
      else setResult(data);
    } catch (err) {
      setError("Failed to connect to simulation server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Input Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl text-center">
          <h2 className="text-3xl font-black mb-6 flex items-center justify-center gap-3 text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">
            <Swords className="text-orange-500" size={32} /> Head-to-Head AI Predictor
          </h2>
          <p className="text-slate-400 mb-8 max-w-2xl mx-auto">
            Enter two player tags. We will fetch their live active decks and run 5,000 Monte Carlo match simulations to predict the winner based on deck synergy and counters.
          </p>
          
          <form onSubmit={handleSimulate} className="flex flex-col md:flex-row items-center justify-center gap-6">
            <input
              type="text"
              placeholder="Player 1 Tag (e.g. 9PN9U9)"
              value={tag1}
              onChange={(e) => setTag1(e.target.value.toUpperCase())}
              className="w-full md:w-64 bg-slate-950 border-2 border-blue-500/50 rounded-lg py-3 px-4 focus:outline-none focus:border-blue-400 text-center uppercase font-bold"
            />
            
            <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center font-black text-slate-400 shrink-0 border border-slate-700 shadow-inner">
              VS
            </div>

            <input
              type="text"
              placeholder="Player 2 Tag (e.g. 2CCCP)"
              value={tag2}
              onChange={(e) => setTag2(e.target.value.toUpperCase())}
              className="w-full md:w-64 bg-slate-950 border-2 border-red-500/50 rounded-lg py-3 px-4 focus:outline-none focus:border-red-400 text-center uppercase font-bold"
            />
          </form>

          <button 
            onClick={handleSimulate}
            disabled={loading}
            className="mt-8 px-12 py-3 bg-gradient-to-r from-orange-600 to-red-600 hover:scale-105 transition-transform rounded-full font-black tracking-widest uppercase shadow-lg shadow-orange-500/20"
          >
            {loading ? "Simulating Battles..." : "Initialize Combat Simulation"}
          </button>
          {error && <p className="text-red-400 mt-4 font-bold">{error}</p>}
        </div>

        {/* Results Section */}
        {result && (
          <div className="animate-fade-in space-y-8">
            {/* The Big Progress Bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-center">
              <h3 className="text-xl font-bold text-slate-400 mb-6 flex items-center justify-center gap-2">
                <Zap className="text-yellow-400" /> Simulation Results ({result.simulation.iterations.toLocaleString()} Iterations)
              </h3>
              
              <div className="flex justify-between items-end mb-2 px-2">
                <div className="text-left">
                  <p className="text-3xl font-black text-blue-400">{result.simulation.p1_win_probability}%</p>
                  <p className="text-sm font-bold text-slate-500">{result.player1.name} Win Rate</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black text-red-400">{result.simulation.p2_win_probability}%</p>
                  <p className="text-sm font-bold text-slate-500">{result.player2.name} Win Rate</p>
                </div>
              </div>

              <div className="w-full h-8 bg-slate-800 rounded-full overflow-hidden flex border border-slate-700">
                <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-1000" style={{ width: `${result.simulation.p1_win_probability}%` }} />
                <div className="h-full bg-gradient-to-l from-red-600 to-red-400 transition-all duration-1000" style={{ width: `${result.simulation.p2_win_probability}%` }} />
              </div>
            </div>

            {/* Deck Displays */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Player 1 Deck */}
              <div className="bg-slate-900 border border-blue-500/30 rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-blue-500" />
                <h4 className="text-2xl font-black mb-1">{result.player1.name}</h4>
                <p className="text-slate-400 font-bold mb-4">🏆 {result.player1.trophies}</p>
                <div className="grid grid-cols-4 gap-2">
                  {result.player1.deck.map((card, i) => (
                    <img key={i} src={card.image} alt={card.name} className="w-full rounded-md drop-shadow-md" />
                  ))}
                </div>
              </div>

              {/* Player 2 Deck */}
              <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 relative overflow-hidden text-right">
                <div className="absolute top-0 right-0 w-2 h-full bg-red-500" />
                <h4 className="text-2xl font-black mb-1">{result.player2.name}</h4>
                <p className="text-slate-400 font-bold mb-4">{result.player2.trophies} 🏆</p>
                <div className="grid grid-cols-4 gap-2">
                  {result.player2.deck.map((card, i) => (
                    <img key={i} src={card.image} alt={card.name} className="w-full rounded-md drop-shadow-md" />
                  ))}
                </div>
              </div>
            </div>
            
          </div>
        )}
      </div>
    </div>
  );
}