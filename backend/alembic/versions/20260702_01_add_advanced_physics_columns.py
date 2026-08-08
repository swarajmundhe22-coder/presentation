"""Add advanced physics and assessment columns to simulation table.

Revision ID: 20260702_01
Revises: 20260409_01
Create Date: 2026-07-02 10:00:00.000000

"""
from __future__ import annotations

from typing import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "20260702_01"
down_revision: str | None = None  # independent migration — old file lacks revision var
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Add JSON/text columns for advanced assessment blobs (Phase 3.3-3.5)
    op.add_column("simulation", sa.Column("coating_assessment_json", sa.Text(), nullable=True))
    op.add_column("simulation", sa.Column("galvanic_assessment_json", sa.Text(), nullable=True))
    op.add_column("simulation", sa.Column("corrosion_fatigue_assessment_json", sa.Text(), nullable=True))

    # Add microclimate zone (Phase 8.1)
    op.add_column("simulation", sa.Column("microclimate_zone", sa.String(30), nullable=True))
    op.add_column("simulation", sa.Column("time_of_wetness_hours", sa.Float(), nullable=True))
    op.add_column("simulation", sa.Column("pitting_factor", sa.Float(), nullable=True))

    # Add corrosion allowance optimizer results
    op.add_column("simulation", sa.Column("optimal_allowance_mm", sa.Float(), nullable=True))
    op.add_column("simulation", sa.Column("lifecycle_cost_usd", sa.Float(), nullable=True))

    # Create indexes for new query paths
    op.create_index("ix_simulation_microclimate_zone", "simulation", ["microclimate_zone"])
    op.create_index("ix_simulation_pitting_factor", "simulation", ["pitting_factor"])
    op.create_index("ix_simulation_time_of_wetness", "simulation", ["time_of_wetness_hours"])


def downgrade() -> None:
    op.drop_index("ix_simulation_time_of_wetness", table_name="simulation")
    op.drop_index("ix_simulation_pitting_factor", table_name="simulation")
    op.drop_index("ix_simulation_microclimate_zone", table_name="simulation")

    op.drop_column("simulation", "lifecycle_cost_usd")
    op.drop_column("simulation", "optimal_allowance_mm")
    op.drop_column("simulation", "pitting_factor")
    op.drop_column("simulation", "time_of_wetness_hours")
    op.drop_column("simulation", "microclimate_zone")
    op.drop_column("simulation", "corrosion_fatigue_assessment_json")
    op.drop_column("simulation", "galvanic_assessment_json")
    op.drop_column("simulation", "coating_assessment_json")
