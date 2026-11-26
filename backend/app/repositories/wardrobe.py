from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.clothing_item import ClothingItem


class WardrobeRepository:
    def __init__(self, session: AsyncSession, user_id: UUID):
        self.session = session
        self.user_id = user_id

    async def list(self) -> list[ClothingItem]:
        result = await self.session.scalars(
            select(ClothingItem)
            .where(ClothingItem.user_id == self.user_id)
            .order_by(ClothingItem.created_at.desc(), ClothingItem.id.desc())
        )
        return list(result)

    async def get(self, item_id: UUID) -> ClothingItem | None:
        return await self.session.scalar(
            select(ClothingItem).where(
                ClothingItem.id == item_id, ClothingItem.user_id == self.user_id
            )
        )
