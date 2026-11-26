from dataclasses import dataclass
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ValidationError

from app.core.config import Settings, get_settings

bearer = HTTPBearer(auto_error=False)


class SupabaseUser(BaseModel):
    id: UUID


@dataclass(frozen=True)
class CurrentUser:
    id: UUID


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    settings: Settings = Depends(get_settings),
) -> CurrentUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication required")

    # Supabase validates the token and checks the current user's status.
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                f"{str(settings.supabase_url).rstrip('/')}/auth/v1/user",
                headers={
                    "apikey": settings.supabase_anon_key,
                    "Authorization": f"Bearer {credentials.credentials}",
                },
            )
    except httpx.RequestError as exc:
        raise HTTPException(status_code=503, detail="Authentication service unavailable") from exc

    if response.status_code in (401, 403):
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    if not response.is_success:
        raise HTTPException(status_code=503, detail="Authentication service unavailable")
    try:
        return CurrentUser(id=SupabaseUser.model_validate(response.json()).id)
    except (ValueError, ValidationError) as exc:
        raise HTTPException(status_code=503, detail="Invalid authentication service response") from exc
