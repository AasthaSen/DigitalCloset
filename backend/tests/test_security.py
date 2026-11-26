from uuid import uuid4

import httpx
import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from app.core.config import Settings
from app.core.security import get_current_user
from app.main import app


@pytest.mark.asyncio
async def test_missing_credentials_are_rejected():
    with pytest.raises(HTTPException) as exc:
        await get_current_user(None, Settings())
    assert exc.value.status_code == 401


@pytest.mark.asyncio
async def test_protected_route_rejects_missing_credentials():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/wardrobe")
    assert response.status_code == 401


@pytest.mark.asyncio
@pytest.mark.parametrize(("status_code", "body", "expected"), [
    (401, {}, 401),
    (403, {}, 401),
    (500, {}, 503),
    (200, {"id": "not-a-uuid"}, 503),
])
async def test_invalid_token_and_auth_service_failures(monkeypatch, status_code, body, expected):
    class FakeClient:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, *args, **kwargs):
            return httpx.Response(status_code, json=body)

    monkeypatch.setattr("app.core.security.httpx.AsyncClient", FakeClient)
    with pytest.raises(HTTPException) as exc:
        await get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials="token"), Settings())
    assert exc.value.status_code == expected


@pytest.mark.asyncio
async def test_validated_supabase_user_id_is_used(monkeypatch):
    user_id = uuid4()

    class FakeClient:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, headers):
            assert url == "https://example.supabase.co/auth/v1/user"
            assert headers["Authorization"] == "Bearer token"
            return httpx.Response(200, json={"id": str(user_id)})

    monkeypatch.setattr("app.core.security.httpx.AsyncClient", FakeClient)
    user = await get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials="token"), Settings())
    assert user.id == user_id


@pytest.mark.asyncio
async def test_auth_network_failure_is_not_treated_as_an_invalid_session(monkeypatch):
    class FakeClient:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, headers):
            raise httpx.ConnectError("unavailable")

    monkeypatch.setattr("app.core.security.httpx.AsyncClient", FakeClient)
    with pytest.raises(HTTPException) as exc:
        await get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials="token"), Settings())
    assert exc.value.status_code == 503
