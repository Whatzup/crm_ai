from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.teams import CreateTeamRequest, TeamResponse, UpdateTeamRequest
from app.services.teams_service import create_team, get_team, list_teams, update_team


router = APIRouter(prefix="/teams")


@router.get("", response_model=list[TeamResponse])
def get_teams(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    team_type: Optional[str ] = Query(default=None),
    region: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[TeamResponse]:
    try:
        teams = list_teams(
            db,
            query=query,
            status=status_filter,
            team_type=team_type,
            region=region,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.teams table is missing. Run sample-data import first.",
        ) from exc
    return [TeamResponse.model_validate(team, from_attributes=True) for team in teams]


@router.get("/{team_id}", response_model=TeamResponse)
def get_team_by_id(
    team_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> TeamResponse:
    team = get_team(db, team_id)
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")
    return TeamResponse.model_validate(team, from_attributes=True)


@router.post("", response_model=TeamResponse, status_code=status.HTTP_201_CREATED)
def create_team_record(
    payload: CreateTeamRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> TeamResponse:
    existing = get_team(db, payload.team_id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Team ID already exists")
    team = create_team(db, payload)
    return TeamResponse.model_validate(team, from_attributes=True)


@router.patch("/{team_id}", response_model=TeamResponse)
def update_team_record(
    team_id: str,
    payload: UpdateTeamRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> TeamResponse:
    team = get_team(db, team_id)
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")
    updated = update_team(db, team, payload)
    return TeamResponse.model_validate(updated, from_attributes=True)

