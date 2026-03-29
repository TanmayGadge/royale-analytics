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

// Mock Data - In production, fetch this from https://api.clashroyale.com/v1/cards
const ALL_CARDS = [
  {
    id: "hog",
    name: "Hog Rider",
    elixir: 4,
    image: "/assets/hog-rider.png",
  },
  {
    id: "log",
    name: "The Log",
    elixir: 2,
    image: "/assets/the-log.png",
  },
  {
    id: "pekka",
    name: "P.E.K.K.A",
    elixir: 7,
    image: "/assets/pekka.png",
  },
  {
    id: "zap",
    name: "Zap",
    elixir: 2,
    image: "/assets/zap.png",
  },
  {
    id: "fireball",
    name: "Fireball",
    elixir: 4,
    image: "/assets/fireball.png",
  },
  {
    id: "mega-knight",
    name: "Mega Knight",
    elixir: 7,
    image: "/assets/mega-knight.png",
  },
  // Add more cards...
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
      className={`relative group cursor-grab active:cursor-grabbing w-20 h-24 bg-blue-900/40 rounded-lg border border-blue-400/30 overflow-hidden transition-all hover:scale-105 ${isDragging ? "opacity-50" : ""}`}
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
        ${isOver ? "border-yellow-400 bg-yellow-400/10" : "border-slate-700 bg-slate-800/50"}`}
    >
      {card ? (
        <>
          <img
            src={card.image}
            className="w-full h-full object-cover rounded-lg"
          />
          <button
            onClick={() => onRemove(id)}
            className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 hover:bg-red-600"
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
  const [playerDeck, setPlayerDeck] = useState(Array(8).fill(null));
  const [opponentDeck, setOpponentDeck] = useState(Array(8).fill(null));
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCard, setActiveCard] = useState(null);
  const [allCards, setAllCards] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    for (let i = 0; i < playerDeck.length; i++) {
      console.log(playerDeck[i]);
    }
  }, [playerDeck]);

  React.useEffect(() => {
    const fetchCards = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/cards");
        const data = await response.json();

        // console.log(`API data recieved: ${data}`);
        // console.log(`Is it an array: ${Array.isArray(data)}`);

        setAllCards(data);
        setLoading(false);
      } catch (error) {
        console.log(`Error fetching Cards Data: ${error}`);
        setLoading(false);
      }
    };

    fetchCards();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  );

  const handleDragStart = (e) => {
    setActiveCard(e.active.data.current.card);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;

    const card = active.data.current.card;
    const targetId = over.id; // e.g., "player-0" or "opponent-4"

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

  const filteredCards = allCards.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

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
                <div className="w-2 h-6 bg-red-500 rounded-full" /> Opponent
                Deck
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
          <div className="bg-slate-900 rounded-2xl border border-slate-800 flex flex-col h-[600px] w-[200%]">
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
              <div className="text-white p-10">Loading Cards...</div>
            ) : (
              <div className="flex-1 p-4 grid overflow-y-auto grid-cols-4 gap-3 custom-scrollbar">
                {filteredCards.map((card) => (
                  <DraggableCard key={card.id} card={card} location="gallery" />
                ))}
              </div>
            )}
          </div>
        </div>
      </DndContext>

      {/* ANALYZE BUTTON */}
      <div className="mt-12 flex justify-center">
        <button className="bg-gradient-to-r from-blue-600 to-indigo-600 px-12 py-4 rounded-full font-black text-lg tracking-widest hover:scale-105 transition-transform shadow-lg shadow-blue-500/20 uppercase">
          Run Win-Rate Analysis
        </button>
      </div>
    </div>
  );
}
