from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Category(StrEnum):
    TOPWEAR = "topwear"
    BOTTOMWEAR = "bottomwear"
    ONE_PIECE = "one_piece"
    ETHNIC_SAREE = "ethnic_saree"
    ETHNIC_BLOUSE = "ethnic_blouse"
    ETHNIC_KURTA = "ethnic_kurta"
    ETHNIC_LEHENGA = "ethnic_lehenga"
    ETHNIC_DUPATTA = "ethnic_dupatta"
    OUTERWEAR = "outerwear"
    FOOTWEAR = "footwear"
    ACCESSORY = "accessory"


class ItemFields(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    category: Category
    color: str | None = Field(default=None, max_length=50)
    fabric: str | None = Field(default=None, max_length=100)
    occasion: str | None = Field(default=None, max_length=100)
    price_paise: int | None = Field(default=None, ge=0, le=2_147_483_647, strict=True)

    @field_validator("color", "fabric", "occasion")
    @classmethod
    def empty_to_none(cls, value: str | None) -> str | None:
        return value or None


class ItemResponse(ItemFields):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime
