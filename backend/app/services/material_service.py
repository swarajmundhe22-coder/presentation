from uuid import UUID

from app.models.material import MaterialCreate, MaterialRead, MaterialUpdate
from app.models.pagination import MaterialListQuery, PaginatedResponse
from app.repositories.material_repository import MaterialRepository


class MaterialService:
    """Material service that coordinates business logic and repository access."""

    def __init__(self, repository: MaterialRepository) -> None:
        self.repository = repository

    async def create_material(self, payload: MaterialCreate, user_id: UUID | None = None) -> MaterialRead:
        return await self.repository.create(payload, user_id=user_id)

    async def get_material(self, material_id: UUID, user_id: UUID | None = None) -> MaterialRead:
        if user_id:
            return await self.repository.get_by_id_for_user(material_id, user_id)
        return await self.repository.get_by_id(material_id)

    async def list_materials(self, query: MaterialListQuery) -> PaginatedResponse[MaterialRead]:
        return await self.repository.list_paginated(query)

    async def update_material(self, material_id: UUID, payload: MaterialUpdate, user_id: UUID | None = None) -> MaterialRead:
        return await self.repository.update(material_id, payload, user_id=user_id)

    async def delete_material(self, material_id: UUID, user_id: UUID | None = None) -> None:
        await self.repository.delete(material_id, user_id=user_id)

