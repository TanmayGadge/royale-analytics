import React, { useState } from "react";
import {
  DndContext,
  useDraggable,
  useDroppable,
  DragOverlay,
  useSensor,
  PointerSensor,
  useSensors,
} from "@dnd-kit/core";
import { Search, Info, X } from "lucide-react";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

// Register the Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// Mock Data - In production, fetch this from https://api.clashroyale.com/v1/cards
const ALL_CARDS = [
  { id: "hog", name: "Hog Rider", elixir: 4, image: "/assets/hog-rider.png" },
  { id: "log", name: "The Log", elixir: 2, image: "/assets/the-log.png" },
  { id: "pekka", name: "P.E.K.K.A", elixir: 7, image: "/assets/pekka.png" },
  { id: "zap", name: "Zap", elixir: 2, image: "/assets/zap.png" },
  { id: "fireball", name: "Fireball", elixir: 4, image: "/assets/fireball.png" },
  { id: "mega-knight", name: "Mega Knight", elixir: 7, image: "/assets/mega-knight.png" },
];

const DraggableCard = ({ card, location }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `${location}-${card.id}`,
      data: { card, from: location },
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 50,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`relative group cursor-grab active:cursor-grabbing w-20 h-24 bg-blue-900/40 rounded-lg border border-blue-400/30 overflow-hidden transition-all hover:scale-105 ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <img
        src={card.image}
        alt={card.name}
        className="w-full h-full object-cover"
      />
      <div className="absolute bottom-0 right-0 bg-purple-600 text-white text-[10px] px-1 rounded-tl-md font-bold">
        {card.elixir}
      </div>
    </div>
  );
};

const DeckSlot = ({ id, card, onRemove }) => {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`w-20 h-24 rounded-lg border-2 border-dashed transition-colors flex items-center justify-center relative
        ${
          isOver
            ? "border-yellow-400 bg-yellow-400/10"
            : "border-slate-700 bg-slate-800/50"
        }`}
    >
      {card ? (
        <>
          <img
            src={card.image}
            alt={card.name}
            className="w-full h-full object-cover rounded-lg"
          />
          <button
            onClick={() => onRemove(id)}
            className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 hover:bg-red-600 z-10"
          >
            <X size={12} className="text-white" />
          </button>
        </>
      ) : (
        <span className="text-slate-600 text-[10px] uppercase font-bold text-center px-1">
          Drop Card
        </span>
      )}
    </div>
  );
};

export default function DeckBuilder() {
  // --- STATES ---
  const [playerDeck, setPlayerDeck] = useState(Array(8).fill(null));
  const [opponentDeck, setOpponentDeck] = useState(Array(8).fill(null));
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCard, setActiveCard] = useState(null);
  const [allCards, setAllCards] = useState([]);
  const [loading, setLoading] = useState(true);

  // New states for the Analysis feature
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  // --- EFFECTS ---
  React.useEffect(() => {
    // Keeping your debug log
    // console.log("Player Deck updated:", playerDeck);
  }, [playerDeck]);

  React.useEffect(() => {
    const fetchCards = async () => {
      try {
        const response = await fetch("http://localhost:8001/api/cards");
        const data = await response.json();
        setAllCards(data);
        setLoading(false);
      } catch (error) {
        console.log(`Error fetching Cards Data: ${error}`);
        setLoading(false);
      }
    };
    fetchCards();
  }, []);

  // --- HANDLERS ---
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const handleDragStart = (e) => {
    setActiveCard(e.active.data.current.card);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;

    const card = active.data.current.card;
    const targetId = over.id;

    if (targetId.startsWith("player")) {
      const index = parseInt(targetId.split("-")[1]);
      const newDeck = [...playerDeck];
      newDeck[index] = card;
      setPlayerDeck(newDeck);
    } else if (targetId.startsWith("opponent")) {
      const index = parseInt(targetId.split("-")[1]);
      const newDeck = [...opponentDeck];
      newDeck[index] = card;
      setOpponentDeck(newDeck);
    }
    setActiveCard(null);
  };

  const handleAnalyze = async () => {
    // Validation: Ensure both decks have exactly 8 cards
    if (playerDeck.includes(null) || opponentDeck.includes(null)) {
      alert("⚠️ Please fill both decks with 8 cards before analyzing!");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const response = await fetch("http://localhost:8001/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player_deck: playerDeck,
          opponent_deck: opponentDeck,
        }),
      });

      const data = await response.json();
      setAnalysisResult(data);
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("Failed to connect to the simulation server.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredCards = allCards.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- ELIXIR CHART LOGIC ---
  const getElixirData = (deck) => {
    // Track how many cards cost 1, 2, 3... up to 7+
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, "7+": 0 };
    let totalElixir = 0;
    let cardCount = 0;

    deck.forEach((card) => {
      if (card) {
        const cost = card.elixir >= 7 ? "7+" : card.elixir;
        distribution[cost] += 1;
        totalElixir += card.elixir;
        cardCount += 1;
      }
    });

    const average = cardCount > 0 ? (totalElixir / cardCount).toFixed(1) : "0.0";
    return { distribution, average };
  };

  const pData = getElixirData(playerDeck);
  const oData = getElixirData(opponentDeck);

  const chartData = {
    labels: ["1", "2", "3", "4", "5", "6", "7+"],
    datasets: [
      {
        label: "Your Deck",
        data: Object.values(pData.distribution),
        backgroundColor: "rgba(59, 130, 246, 0.8)", // Tailwind blue-500
        borderRadius: 4,
      },
      {
        label: "Opponent Deck",
        data: Object.values(oData.distribution),
        backgroundColor: "rgba(239, 68, 68, 0.8)", // Tailwind red-500
        borderRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, color: "#94a3b8" }, // Tailwind slate-400
        grid: { color: "#334155" }, // Tailwind slate-700
      },
      x: {
        ticks: { color: "#94a3b8" },
        grid: { display: false },
      },
    },
    plugins: {
      legend: {
        labels: { color: "#f1f5f9" }, // Tailwind slate-100
      },
    },
  };

  // --- RENDER ---
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <DndContext
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        sensors={sensors}
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* LEFT: Decks Section */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-blue-400">
                <div className="w-2 h-6 bg-blue-500 rounded-full" /> Your Deck
              </h2>
              <div className="grid grid-cols-4 gap-3 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                {playerDeck.map((card, i) => (
                  <DeckSlot
                    key={`p-${i}`}
                    id={`player-${i}`}
                    card={card}
                    onRemove={(id) => {
                      const newDeck = [...playerDeck];
                      newDeck[i] = null;
                      setPlayerDeck(newDeck);
                    }}
                  />
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-red-400">
                <div className="w-2 h-6 bg-red-500 rounded-full" /> Opponent Deck
              </h2>
              <div className="grid grid-cols-4 gap-3 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                {opponentDeck.map((card, i) => (
                  <DeckSlot
                    key={`o-${i}`}
                    id={`opponent-${i}`}
                    card={card}
                    onRemove={(id) => {
                      const newDeck = [...opponentDeck];
                      newDeck[i] = null;
                      setOpponentDeck(newDeck);
                    }}
                  />
                ))}
              </div>

              <DragOverlay dropAnimation={null}>
                {activeCard ? (
                  <div className="w-20 h-24 bg-blue-600 rounded-lg shadow-2xl scale-110 cursor-grabbing border-2 border-white ring-4 ring-blue-500/20 overflow-hidden transition-transform pointer-events-none">
                    <img
                      src={activeCard.image}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-0 right-0 bg-purple-600 text-white text-[10px] px-1 rounded-tl-md font-bold">
                      {activeCard.elixir}
                    </div>
                  </div>
                ) : null}
              </DragOverlay>
            </section>
          </div>

          {/* RIGHT: Card Gallery */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 flex flex-col h-[600px] w-full lg:col-span-2">
            <div className="p-4 border-b border-slate-800">
              <div className="relative">
                <Search
                  className="absolute left-3 top-2.5 text-slate-500"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Search cards..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-blue-500 transition-colors"
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="text-slate-400 flex items-center justify-center h-full">
                Loading Cards from Database...
              </div>
            ) : (
              <div className="flex-1 p-4 grid overflow-y-auto grid-cols-4 gap-3 custom-scrollbar content-start">
                {filteredCards.map((card) => (
                  <DraggableCard key={card.id} card={card} location="gallery" />
                ))}
              </div>
            )}
          </div>
        </div>
      </DndContext>

      {/* --- NEW LIVE ELIXIR CURVE CHART --- */}
      <div className="max-w-6xl mx-auto mt-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex justify-between items-end mb-6">
          <h3 className="text-xl font-bold text-slate-200">Live Elixir Curve</h3>
          <div className="flex gap-8 text-sm font-bold">
            <div className="text-blue-400">
              Avg Cost: <span className="text-2xl">{pData.average}</span>
            </div>
            <div className="text-red-400">
              Avg Cost: <span className="text-2xl">{oData.average}</span>
            </div>
          </div>
        </div>
        <div className="h-64 w-full">
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* --- ANALYZE BUTTON & RESULTS AREA --- */}
      <div className="mt-12 flex flex-col items-center gap-8 pb-12 max-w-6xl mx-auto">
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className={`px-12 py-4 rounded-full font-black text-lg tracking-widest uppercase transition-all shadow-lg 
            ${
              isAnalyzing
                ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 shadow-blue-500/20 text-white"
            }`}
        >
          {isAnalyzing ? "Simulating 5,000 Matches..." : "Run Win-Rate Analysis"}
        </button>

        {/* RESULTS DASHBOARD */}
        {analysisResult && (
          <div className="w-full max-w-3xl bg-slate-900 border-2 border-slate-700 rounded-2xl p-8 animate-fade-in shadow-2xl">
            <h3 className="text-2xl font-bold text-center mb-6 text-slate-200">
              Simulation Results
            </h3>

            <div className="flex flex-col md:flex-row items-center justify-around mb-8 gap-6 md:gap-0">
              <div className="text-center">
                <p className="text-slate-400 text-sm uppercase tracking-wider mb-2">
                  Player Win Probability
                </p>
                <div
                  className={`text-6xl font-black ${
                    analysisResult.win_probability >= 50
                      ? "text-green-400"
                      : "text-red-400"
                  }`}
                >
                  {analysisResult.win_probability}%
                </div>
              </div>

              <div className="hidden md:block w-px h-24 bg-slate-700"></div>

              <div className="text-center">
                <p className="text-slate-400 text-sm uppercase tracking-wider mb-2">
                  Matches Simulated
                </p>
                <div className="text-4xl font-bold text-blue-400">
                  {analysisResult.iterations.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 flex items-start gap-4">
              <Info className="text-blue-400 shrink-0 mt-1" />
              <div>
                <h4 className="font-bold text-slate-200 mb-1">
                  AI Strategic Recommendation
                </h4>
                <p className="text-slate-400">
                  {analysisResult.recommendation}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}