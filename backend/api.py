from pymongo import MongoClient
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from os import getenv
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import random

# --- 1. NEW IMPORTS FOR PLAYER PROFILE ---
import requests
from urllib.parse import quote

load_dotenv("backend/.env")

app = FastAPI()
router = APIRouter()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# --- 2. CLASH ROYALE API CONSTANTS ---
CR_API_KEY = getenv("CLASH_ROYALE_API_KEY")
CR_BASE_URL = "https://proxy.royaleapi.dev/v1"

print(f"🕵️ DEBUG SECRET KEY: {CR_API_KEY}")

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
                
                damage = self.calculate_damage(played, hand2)
                hp2 -= damage
                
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
        base_dmg = attacker.get('pressure', 200) 
        counter_multipliers = [self.matrix.get(f"{attacker['slug']}_vs_{d['slug']}", 1.0) for d in defender_hand]
        best_counter = min(counter_multipliers) 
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

class MatchupRequest(BaseModel):
    player_deck: List[dict]
    opponent_deck: List[dict]


# ==========================================
#               API ROUTES
# ==========================================

@app.get("/api/cards", response_model=List[Card])
async def get_all_cards():
    return list(db['cards'].find({},{"_id": 0}))

@app.post("/api/analyze")
async def analyze_matchup(req: MatchupRequest):
    interaction_matrix = {
        "hog-rider_vs_cannon": 0.1,  
        "hog-rider_vs_fireball": 0.5, 
        "pekka_vs_skeleton-army": 0.05
    }

    sim = ClashSimulator(req.player_deck, req.opponent_deck, interaction_matrix)
    
    iterations = 5000
    wins = sum(sim.simulate_single_match() for _ in range(iterations))
    win_probability = (wins / iterations) * 100
    
    return {
        "win_probability": round(win_probability, 2),
        "iterations": iterations,
        "recommendation": "Try adding a small spell to counter swarms" if win_probability < 50 else "Solid matchup advantage"
    }

# --- 3. NEW LIVE PLAYER PROFILE ROUTE ---
@app.get("/api/player/{tag}")
def get_player_stats(tag: str):
    formatted_tag = quote(f"#{tag}")
    
    headers = {
        "Authorization": f"Bearer {CR_API_KEY}",
        "Accept": "application/json"
    }
    
    try:
        # 1. Fetch main profile stats
        profile_response = requests.get(f"{CR_BASE_URL}/players/{formatted_tag}", headers=headers)
        
        # 2. Fetch the Battle Log (Last 5 matches)
        battle_response = requests.get(f"{CR_BASE_URL}/players/{formatted_tag}/battlelog", headers=headers)
        
        if profile_response.status_code != 200:
            return {"error": "Player not found or API key invalid"}
            
        profile_data = profile_response.json()
        battle_data = battle_response.json() if battle_response.status_code == 200 else []
        
        # 3. Clean up the Battle Log
        recent_battles = []
        for battle in battle_data[:5]: # Grab only the last 5
            team = battle["team"][0]
            opponent = battle["opponent"][0]
            
            # Determine outcome based on crowns
            if team["crowns"] > opponent["crowns"]:
                outcome = "Victory"
            elif team["crowns"] < opponent["crowns"]:
                outcome = "Defeat"
            else:
                outcome = "Draw"
                
            recent_battles.append({
                "time": battle.get("battleTime"),
                "mode": battle.get("type", "Unknown Mode").replace("_", " ").title(),
                "outcome": outcome,
                "teamCrowns": team["crowns"],
                "opponentCrowns": opponent["crowns"],
                "opponentName": opponent["name"]
            })

        # 4. Send everything to React
        return {
            "name": profile_data.get("name"),
            "tag": profile_data.get("tag"),
            "trophies": profile_data.get("trophies"),
            "bestTrophies": profile_data.get("bestTrophies"),
            "wins": profile_data.get("wins"),
            "losses": profile_data.get("losses"),
            "arena": profile_data.get("arena", {}).get("name", "Unknown Arena"),
            "clan": profile_data.get("clan", {}).get("name", "No Clan"),
            "currentDeck": profile_data.get("currentDeck", []), # <-- Added Deck
            "battleLog": recent_battles # <-- Added Battle Log
        }

    except Exception as e:
        return {"error": str(e)}
    
# --- NEW: LIVE CLAN ROSTER ROUTE ---
@app.get("/api/clan/{tag}")
def get_clan_stats(tag: str):
    formatted_tag = quote(f"#{tag}")
    
    headers = {
        "Authorization": f"Bearer {CR_API_KEY}",
        "Accept": "application/json"
    }
    
    try:
        response = requests.get(f"{CR_BASE_URL}/clans/{formatted_tag}", headers=headers)
        
        if response.status_code != 200:
            return {"error": "Clan not found or API key invalid"}
            
        data = response.json()
        
        # Clean up the roster data
        members = []
        for member in data.get("memberList", []):
            members.append({
                "tag": member.get("tag"),
                "name": member.get("name"),
                "role": member.get("role", "member").capitalize(),
                "trophies": member.get("trophies"),
                "donations": member.get("donations"),
                "rank": member.get("clanRank")
            })
            
        return {
            "name": data.get("name"),
            "tag": data.get("tag"),
            "description": data.get("description"),
            "type": data.get("type", "Unknown"),
            "score": data.get("clanScore"),
            "warTrophies": data.get("clanWarTrophies"),
            "memberCount": data.get("members"),
            "members": members
        }

    except Exception as e:
        return {"error": str(e)}
    
# --- NEW: HEAD-TO-HEAD MATCHUP PREDICTOR ---
@app.get("/api/compare/{tag1}/{tag2}")
def compare_players(tag1: str, tag2: str):
    headers = {
        "Authorization": f"Bearer {CR_API_KEY}",
        "Accept": "application/json"
    }
    
    try:
        # 1. Fetch both players from Supercell
        p1_res = requests.get(f"{CR_BASE_URL}/players/{quote(f'#{tag1}')}", headers=headers)
        p2_res = requests.get(f"{CR_BASE_URL}/players/{quote(f'#{tag2}')}", headers=headers)
        
        if p1_res.status_code != 200 or p2_res.status_code != 200:
            return {"error": "One or both players not found."}
            
        p1_data = p1_res.json()
        p2_data = p2_res.json()

        # 2. Format the Supercell decks so your Simulator can read them
        def format_deck(api_deck):
            formatted = []
            for card in api_deck:
                # Generate a slug from the name (e.g., "Hog Rider" -> "hog-rider")
                slug = card["name"].lower().replace(" ", "-").replace(".", "")
                formatted.append({
                    "name": card["name"],
                    "slug": slug,
                    "elixir": card.get("elixirCost", 4),
                    "image": card.get("iconUrls", {}).get("medium", "")
                })
            return formatted

        deck1 = format_deck(p1_data.get("currentDeck", []))
        deck2 = format_deck(p2_data.get("currentDeck", []))

        # 3. Run the Monte Carlo Simulation using their live decks!
        interaction_matrix = {
            "hog-rider_vs_cannon": 0.1,  
            "hog-rider_vs_fireball": 0.5, 
            "pekka_vs_skeleton-army": 0.05
        }
        
        sim = ClashSimulator(deck1, deck2, interaction_matrix)
        iterations = 5000
        p1_wins = sum(sim.simulate_single_match() for _ in range(iterations))
        p1_win_prob = (p1_wins / iterations) * 100

        # 4. Return everything to React
        return {
            "player1": {"name": p1_data["name"], "tag": p1_data["tag"], "trophies": p1_data["trophies"], "deck": deck1},
            "player2": {"name": p2_data["name"], "tag": p2_data["tag"], "trophies": p2_data["trophies"], "deck": deck2},
            "simulation": {
                "p1_win_probability": round(p1_win_prob, 2),
                "p2_win_probability": round(100 - p1_win_prob, 2),
                "iterations": iterations
            }
        }

    except Exception as e:
        return {"error": str(e)}

# ==========================================
#               SERVER START
# ==========================================

if __name__ == "__main__":
    from uvicorn import run
    run(app, port=8001)