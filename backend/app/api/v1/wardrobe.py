from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, get_current_user
from app.models.clothing_item import ClothingItem
from app.repositories.wardrobe import WardrobeRepository
from app.schemas.wardrobe import ItemFields, ItemResponse

router = APIRouter(prefix="/wardrobe", tags=["wardrobe"])


@router.get("", response_model=list[ItemResponse])
async def list_items(
    user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[ClothingItem]:
    return await WardrobeRepository(db, user.id).list()


@router.post("", response_model=ItemResponse, status_code=status.HTTP_201_CREATED)
async def create_item(
    fields: ItemFields,
    user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ClothingItem:
    item = ClothingItem(user_id=user.id, **fields.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.put("/{item_id}", response_model=ItemResponse)
async def update_item(
    item_id: UUID,
    fields: ItemFields,
    user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ClothingItem:
    item = await WardrobeRepository(db, user.id).get(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    for key, value in fields.model_dump().items():
        setattr(item, key, value)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_item(
    item_id: UUID,
    user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    item = await WardrobeRepository(db, user.id).get(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    await db.delete(item)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
