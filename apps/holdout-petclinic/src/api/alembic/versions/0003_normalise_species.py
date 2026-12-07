"""normalise free-text species values

Revision ID: 0003_normalise_species
Revises: 0002_vet_ratings
"""
from alembic import op

revision = "0003_normalise_species"
down_revision = "0002_vet_ratings"

SPECIES_FIXES = [("dog", "Dog"), ("doggo", "Dog"), ("cat", "Cat"), ("kitty", "Cat"), ("bunny", "Rabbit"), ("rabbit", "Rabbit")]


def upgrade():
    for old, new in SPECIES_FIXES:
        op.execute(f"UPDATE pets SET species = '{new}' WHERE lower(species) = '{old}'")


def downgrade():
    pass
