import requests
from pymongo import MongoClient
from slugify import slugify
import os
from dotenv import load_dotenv

load_dotenv()

# Configuration
API_KEY = os.getenv('CLASH_ROYALE_API_KEY')
MONGO_URI = os.getenv('MONGODB_URI')
DB_NAME = "royale-analytics"

ASSETS_DIR = "../public/assets/" 

def setup_directories():
    if not os.path.exists(ASSETS_DIR):
        os.makedirs(ASSETS_DIR)
        print(f"Created directory: {ASSETS_DIR}")

def download_image(url, save_path):
    """Downloads an image if it doesn't already exist."""
    if os.path.exists(save_path):
        return True # Skip if already downloaded
    
    try:
        response = requests.get(url, stream=True)
        if response.status_code == 200:
            with open(save_path, 'wb') as f:
                for chunk in response.iter_content(1024):
                    f.write(chunk)
            return True
    except Exception as e:
        print(f"Failed to download {url}: {e}")
    return False

def sync_cards():
    
    setup_directories()
    
    # 1. Connect to MongoDB
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]
    cards_collection = db["cards"]

    # 2. Fetch from Official API
    headers = {"Authorization": f"Bearer {API_KEY}"}
    print("Fetching card data from RoyaleAPI proxy...")
    
    try:
            response = requests.get(f"https://proxy.royaleapi.dev/v1/cards", headers=headers)
            response.raise_for_status()
            api_data = response.json().get("items", [])
    except Exception as e:
            print(f"API Error: {e}")
            return

        # 3. Process Cards
    for card in api_data:
        card_name = card["name"]
        card_slug = slugify(card_name)
        file_name = f"{card_slug}.png"
        local_path = os.path.join(ASSETS_DIR, file_name)
        
        # Use 'medium' or 'large' icon from the API
        remote_url = card.get("iconUrls", {}).get("medium")
        
        print(f"Processing: {card_name}...", end=" ")

        # Download if missing
        if remote_url and download_image(remote_url, local_path):
            print("Done (Image Saved)")
        else:
            print("Done (Data Only)")

        # 4. Upsert to MongoDB
        card_doc = {
            "id": card["id"],
            "slug": card_slug,
            "name": card_name,
            "elixir": card.get("elixirCost", 0),
            "rarity": card.get("rarity"),
            "image": f"/assets/{file_name}"
        }

        cards_collection.update_one(
            {"id": card["id"]},
            {"$set": card_doc},
            upsert=True
        )

    print(f"\n✅ Successfully synced {len(api_data)} cards and updated assets.")

if __name__ == "__main__":
    sync_cards()