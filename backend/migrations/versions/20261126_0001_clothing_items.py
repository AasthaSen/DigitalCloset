"""Create the first user-owned wardrobe table."""

from alembic import op
import sqlalchemy as sa

revision = "20261126_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "clothing_items",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("category", sa.String(30), nullable=False),
        sa.Column("color", sa.String(50), nullable=True),
        sa.Column("fabric", sa.String(100), nullable=True),
        sa.Column("occasion", sa.String(100), nullable=True),
        sa.Column("price_paise", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_clothing_items_user_created", "clothing_items", ["user_id", "created_at"])
    op.execute(
        "ALTER TABLE clothing_items ADD CONSTRAINT fk_clothing_items_auth_user "
        "FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE"
    )
    # PostgREST must not expose this table: only the backend database role accesses it.
    op.execute("ALTER TABLE clothing_items ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON TABLE clothing_items FROM PUBLIC, anon, authenticated")


def downgrade() -> None:
    op.drop_index("ix_clothing_items_user_created", table_name="clothing_items")
    op.drop_table("clothing_items")
