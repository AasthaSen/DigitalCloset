from uuid import UUID, uuid4

import httpx
import pytest
import pytest_asyncio
from fastapi import Header
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.database import Base, get_db
from app.core.security import CurrentUser, get_current_user
from app.main import app


@pytest_asyncio.fixture
async def client():
    engine = create_async_engine("sqlite+aiosqlite://")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)

    async def db_override():
        async with factory() as db:
            yield db

    async def user_override(x_test_user: UUID = Header()) -> CurrentUser:
        return CurrentUser(id=x_test_user)

    app.dependency_overrides[get_db] = db_override
    app.dependency_overrides[get_current_user] = user_override
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()
    await engine.dispose()


@pytest.mark.asyncio
async def test_crud_is_scoped_to_owner(client):
    owner, other = str(uuid4()), str(uuid4())
    item = {
        "name": "  Wedding saree  ",
        "category": "ethnic_saree",
        "color": " Red ",
        "fabric": "Silk",
        "occasion": "Wedding",
        "price_paise": 125_050,
    }
    created = await client.post("/api/v1/wardrobe", headers={"x-test-user": owner}, json=item)
    assert created.status_code == 201
    body = created.json()
    assert body["name"] == "Wedding saree"
    assert body["color"] == "Red"
    assert body["price_paise"] == 125_050
    assert "user_id" not in body
    item_id = body["id"]

    listed = await client.get("/api/v1/wardrobe", headers={"x-test-user": owner})
    assert [entry["id"] for entry in listed.json()] == [item_id]
    assert (await client.get("/api/v1/wardrobe", headers={"x-test-user": other})).json() == []
    assert (await client.put(f"/api/v1/wardrobe/{item_id}", headers={"x-test-user": other}, json=item)).status_code == 404
    assert (await client.delete(f"/api/v1/wardrobe/{item_id}", headers={"x-test-user": other})).status_code == 404

    item["name"] = "Silk saree"
    updated = await client.put(f"/api/v1/wardrobe/{item_id}", headers={"x-test-user": owner}, json=item)
    assert updated.status_code == 200
    assert updated.json()["name"] == "Silk saree"
    assert (await client.delete(f"/api/v1/wardrobe/{item_id}", headers={"x-test-user": owner})).status_code == 204
    assert (await client.get("/api/v1/wardrobe", headers={"x-test-user": owner})).json() == []


@pytest.mark.asyncio
@pytest.mark.parametrize("payload", [
    {"name": " ", "category": "topwear"},
    {"name": "Item", "category": "unknown"},
    {"name": "Item", "category": "topwear", "user_id": str(uuid4())},
    {"name": "Item", "category": "topwear", "price_paise": -1},
    {"name": "Item", "category": "topwear", "price_paise": 1.5},
])
async def test_rejects_invalid_item_and_user_id_injection(client, payload):
    response = await client.post("/api/v1/wardrobe", headers={"x-test-user": str(uuid4())}, json=payload)
    assert response.status_code == 422
