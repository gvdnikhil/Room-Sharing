"""Test setup: the real app against a throwaway PostgreSQL database.

Every table in that database is dropped first, so it has to be named in
TEST_DATABASE_URL (never DATABASE_URL) and its name must end in "_test".
"""
import asyncio
import os
import uuid

import pytest
from sqlalchemy.engine import make_url

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://postgres:password@localhost:5432/grocery_tracker_test",
)
if not (make_url(TEST_DATABASE_URL).database or "").endswith("_test"):
    raise RuntimeError('TEST_DATABASE_URL must point to a database whose name ends in "_test"')

# Set before the app is imported, so a local .env file can't redirect the tests.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["SECRET_KEY"] = "only-for-tests"
os.environ["CORS_ORIGINS"] = '["*"]'

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.ext.asyncio import create_async_engine  # noqa: E402
from sqlalchemy.pool import NullPool  # noqa: E402

from app.db.base import Base  # noqa: E402
from app.main import app  # noqa: E402


async def _drop_tables() -> None:
    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture(scope="session")
def client():
    asyncio.run(_drop_tables())
    with TestClient(app) as test_client:  # startup creates the tables
        yield test_client


class Roommate:
    """A registered user who sends requests with their own token."""

    def __init__(self, client: TestClient, name: str):
        self._client = client
        self.name = name
        self.email = f"{name.lower()}-{uuid.uuid4().hex[:8]}@example.com"
        self.password = "made-up-password"
        response = client.post(
            "/auth/register",
            json={"name": name, "email": self.email, "password": self.password},
        )
        assert response.status_code == 201, response.text
        self.id = response.json()["user"]["id"]
        self._token = response.json()["access_token"]

    def log_in_again(self) -> None:
        response = self._client.post(
            "/auth/login", json={"email": self.email, "password": self.password}
        )
        assert response.status_code == 200, response.text
        self._token = response.json()["access_token"]

    def get(self, url: str):
        return self._client.get(url, headers=self._headers)

    def post(self, url: str, json: dict):
        return self._client.post(url, json=json, headers=self._headers)

    def create_room(self, name: str) -> dict:
        response = self.post("/rooms", {"name": name})
        assert response.status_code == 201, response.text
        return response.json()

    def join(self, room: dict):
        return self.post("/rooms/join", {"invite_code": room["invite_code"]})

    @property
    def _headers(self) -> dict:
        return {"Authorization": f"Bearer {self._token}"}


@pytest.fixture
def roommate(client):
    """Factory: roommate("Asha") registers a new user with a unique email."""
    return lambda name: Roommate(client, name)
