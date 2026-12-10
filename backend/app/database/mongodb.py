from pymongo import AsyncMongoClient
from app.core.config import settings

class MongoDB:

    client: AsyncMongoClient | None = None
    database = None

    @classmethod
    async def connect(cls):

        cls.client = AsyncMongoClient(
            settings.MONGODB_URL,
            serverSelectionTimeoutMS=5000
        )

        await cls.client.admin.command("ping")

        cls.database = cls.client[settings.DATABASE_NAME]

        print("MongoDB connected successfully")

    @classmethod
    async def close(cls):

        if cls.client:
            await cls.client.close()
            cls.client = None
            cls.database = None

            print("MongoDB connection closed")

def get_database():

    if MongoDB.database is None:
        raise RuntimeError("MongoDB is not connected")

    return MongoDB.database