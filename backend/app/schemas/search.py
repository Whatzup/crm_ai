from pydantic import BaseModel


class SearchItem(BaseModel):
    entity_type: str
    record_id: str
    title: str
    subtitle: str


class GlobalSearchResponse(BaseModel):
    query: str
    accounts: list[SearchItem]
    contacts: list[SearchItem]
    leads: list[SearchItem]
    opportunities: list[SearchItem]
