from fastapi import FastAPI, APIRouter, HTTPException, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List
import uuid
from datetime import datetime


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# Knightmare Game Models
class GameSave(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_name: str
    save_data: dict
    level: int
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class GameSaveCreate(BaseModel):
    player_name: str
    save_data: dict
    level: int

class GameSaveUpdate(BaseModel):
    save_data: dict
    level: int

class Leaderboard(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_name: str
    score: int
    level_reached: int
    completion_time: int  # in seconds
    created_at: datetime = Field(default_factory=datetime.utcnow)

class LeaderboardEntry(BaseModel):
    player_name: str
    score: int
    level_reached: int
    completion_time: int

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.dict()
    status_obj = StatusCheck(**status_dict)
    _ = await db.status_checks.insert_one(status_obj.dict())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Knightmare Game API Routes

@api_router.post("/game/save", response_model=GameSave)
async def save_game(save_request: GameSaveCreate):
    """Save or update a game save"""
    try:
        # Check if save already exists for this player
        existing_save = await db.game_saves.find_one({"player_name": save_request.player_name})
        
        if existing_save:
            # Update existing save
            update_data = {
                "save_data": save_request.save_data,
                "level": save_request.level,
                "updated_at": datetime.utcnow()
            }
            await db.game_saves.update_one(
                {"player_name": save_request.player_name},
                {"$set": update_data}
            )
            
            updated_save = await db.game_saves.find_one({"player_name": save_request.player_name})
            return GameSave(**updated_save)
        else:
            # Create new save
            save_dict = save_request.dict()
            save_obj = GameSave(**save_dict)
            await db.game_saves.insert_one(save_obj.dict())
            return save_obj
            
    except Exception as e:
        logger.error(f"Error saving game: {e}")
        raise HTTPException(status_code=500, detail="Failed to save game")

@api_router.get("/game/load/{player_name}", response_model=GameSave)
async def load_game(player_name: str):
    """Load a game save for a specific player"""
    try:
        save_data = await db.game_saves.find_one({"player_name": player_name})
        if not save_data:
            raise HTTPException(status_code=404, detail="Save game not found")
        
        return GameSave(**save_data)
    except Exception as e:
        logger.error(f"Error loading game: {e}")
        raise HTTPException(status_code=500, detail="Failed to load game")

@api_router.get("/game/saves", response_model=List[GameSave])
async def list_saves():
    """List all game saves"""
    try:
        saves = await db.game_saves.find().to_list(100)
        return [GameSave(**save) for save in saves]
    except Exception as e:
        logger.error(f"Error listing saves: {e}")
        raise HTTPException(status_code=500, detail="Failed to list saves")

@api_router.delete("/game/save/{player_name}")
async def delete_save(player_name: str):
    """Delete a game save"""
    try:
        result = await db.game_saves.delete_one({"player_name": player_name})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Save game not found")
        
        return {"message": f"Save game for {player_name} deleted successfully"}
    except Exception as e:
        logger.error(f"Error deleting save: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete save")

@api_router.post("/game/leaderboard", response_model=Leaderboard)
async def submit_score(entry: LeaderboardEntry):
    """Submit a score to the leaderboard"""
    try:
        leaderboard_entry = Leaderboard(**entry.dict())
        await db.leaderboard.insert_one(leaderboard_entry.dict())
        return leaderboard_entry
    except Exception as e:
        logger.error(f"Error submitting score: {e}")
        raise HTTPException(status_code=500, detail="Failed to submit score")

@api_router.get("/game/leaderboard", response_model=List[Leaderboard])
async def get_leaderboard(limit: int = 10):
    """Get the top scores from the leaderboard"""
    try:
        scores = await db.leaderboard.find().sort("score", -1).limit(limit).to_list(limit)
        return [Leaderboard(**score) for score in scores]
    except Exception as e:
        logger.error(f"Error getting leaderboard: {e}")
        raise HTTPException(status_code=500, detail="Failed to get leaderboard")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
