from typing import Optional
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.team import Team
from app.schemas.teams import CreateTeamRequest, UpdateTeamRequest


def list_teams(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    team_type: Optional[str ] = None,
    region: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Team]:
    statement = select(Team).order_by(Team.team_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Team.team_id.ilike(like_query),
                Team.team_name.ilike(like_query),
                Team.lead_user_id.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Team.status == status)
    if team_type:
        statement = statement.where(Team.team_type == team_type)
    if region:
        statement = statement.where(Team.region == region)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_team(db: Session, team_id: str) -> Optional[Team ]:
    return db.get(Team, team_id)


def create_team(db: Session, payload: CreateTeamRequest) -> Team:
    team = Team(**payload.model_dump())
    db.add(team)
    db.commit()
    db.refresh(team)
    return team


def update_team(db: Session, team: Team, payload: UpdateTeamRequest) -> Team:
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(team, field, value)
    db.commit()
    db.refresh(team)
    return team

