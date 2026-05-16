"""
MongoDB connection using Motor (async PyMongo driver).
Exposes collections used across the app.
"""
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings


class _DB:
    client: AsyncIOMotorClient | None = None
    db = None


db_state = _DB()


async def connect_to_mongo():
    """Initialize the Mongo client and create indexes on startup."""
    db_state.client = AsyncIOMotorClient(settings.MONGO_URI)
    db_state.db = db_state.client[settings.DB_NAME]

    # Indexes for performance + uniqueness
    await db_state.db.users.create_index("email", unique=True)
    await db_state.db.projects.create_index("created_by")
    await db_state.db.tasks.create_index("project_id")
    await db_state.db.tasks.create_index("assigned_to")
    await db_state.db.teams.create_index("created_by")
    print(f"[MongoDB] Connected to database: {settings.DB_NAME}")


async def close_mongo_connection():
    if db_state.client:
        db_state.client.close()
        print("[MongoDB] Connection closed")


# Helper accessors (used by routes)
def get_db():
    return db_state.db


def users_col():
    return db_state.db.users


def projects_col():
    return db_state.db.projects


def tasks_col():
    return db_state.db.tasks


def teams_col():
    return db_state.db.teams
