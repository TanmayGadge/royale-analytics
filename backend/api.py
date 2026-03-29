from pymongo import MongoClient
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from os import getenv
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import random

load_dotenv()

app = FastAPI()
router = APIRouter()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

MATCH_DURATION = 180  # 3 minutes
NORMAL_ELIXIR_RATE = 2.8  # 1 elixir every 2.8s
DOUBLE_ELIXIR_TIME = 120  # Double elixir starts at 2 mins

class ClashSimulator:
    def __init__(self, deck1, deck2, interaction_matrix):
        self.deck1 = deck1  # List of card objects
        self.deck2 = deck2
        self.matrix = interaction_matrix # Map of {card_a_vs_card_b: win_multiplier}

    def simulate_single_match(self):
        # Initial State
        hp1, hp2 = 3000, 3000
        elixir1, elixir2 = 5.0, 5.0
        
        # Shuffle decks and get starting hands (4 cards)
        d1 = random.sample(self.deck1, len(self.deck1))
        d2 = random.sample(self.deck2, len(self.deck2))
        hand1, queue1 = d1[:4], d1[4:]
        hand2, queue2 = d2[:4], d2[4:]

        for t in range(MATCH_DURATION):
            # 1. Generate Elixir
            rate = 2.0 if t >= DOUBLE_ELIXIR_TIME else 1.0
            elixir1 = min(10, elixir1 + (rate / NORMAL_ELIXIR_RATE))
            elixir2 = min(10, elixir2 + (rate / NORMAL_ELIXIR_RATE))

            # 2. Simple "Play" Logic (Heuristic)
            # If a player hits 7 elixir, they "commit" a card
            if elixir1 >= 7:
                played = hand1.pop(0)
                elixir1 -= played['elixir']
                
                # Check for counters in Opponent's hand
                # Calculate damage based on interaction matrix
                damage = self.calculate_damage(played, hand2)
                hp2 -= damage
                
                # Cycle card
                queue1.append(played)
                hand1.append(queue1.pop(0))

            if elixir2 >= 7:
                played = hand2.pop(0)
                elixir2 -= played['elixir']
                damage = self.calculate_damage(played, hand1)
                hp1 -= damage
                queue2.append(played)
                hand2.append(queue2.pop(0))

        return 1 if hp1 > hp2 else 0

    def calculate_damage(self, attacker, defender_hand):
        # This is where your Matchup Dataset comes in.
        # If no specific counter is found, use base card 'pressure' value.
        base_dmg = attacker.get('pressure', 200) 
        
        # Look for the best counter in the opponent's current hand
        counter_multipliers = [self.matrix.get(f"{attacker['slug']}_vs_{d['slug']}", 1.0) for d in defender_hand]
        best_counter = min(counter_multipliers) # Lower means better defense
        
        return base_dmg * best_counter

client = MongoClient(getenv("MONGODB_URI"))
db = client['royale-analytics']

class Card(BaseModel):
    id: int
    slug: str
    name: str
    elixir: int
    rarity: str
    image: str
    

@app.get("/api/cards", response_model=List[Card])
async def get_all_cards():
    return list(db['cards'].find({},{"_id": 0}))


@app.post("/api/analyze")
async def analyze_matchup(player_deck: List[dict], opponent_deck: List[dict]):
    # 1. Fetch interaction weights from MongoDB (pre-calculated from your 1M dataset)
    # For now, we'll use a dummy matrix
    interaction_matrix = {
        "hog-rider_vs_cannon": 0.1,  # Cannon is a hard counter
        "hog-rider_vs_fireball": 0.5, 
        "pekka_vs_skeleton-army": 0.05
    }

    sim = ClashSimulator(player_deck, opponent_deck, interaction_matrix)
    
    # 2. The Monte Carlo Loop
    iterations = 5000
    wins = sum(sim.simulate_single_match() for _ in range(iterations))
    
    win_probability = (wins / iterations) * 100
    
    return {
        "win_probability": round(win_probability, 2),
        "iterations": iterations,
        "recommendation": "Try adding a small spell to counter swarms" if win_probability < 50 else "Solid matchup advantage"
    }


if __name__ == "__main__":
    from uvicorn import run
    run(app, port=8000)