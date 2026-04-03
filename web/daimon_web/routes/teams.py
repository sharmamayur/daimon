from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..db import get_conn

router = APIRouter(prefix="/api/teams", tags=["teams"])


class TeamCreate(BaseModel):
    name: str
    users: list[str] = []


@router.get("")
def list_teams():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    t.id,
                    t.name,
                    t.created_at,
                    COALESCE(array_agg(utm.user_name) FILTER (WHERE utm.user_name IS NOT NULL), '{}') AS users
                FROM teams t
                LEFT JOIN user_team_map utm ON utm.team_id = t.id
                GROUP BY t.id
                ORDER BY t.name
                """
            )
            return [dict(r) for r in cur.fetchall()]


@router.post("", status_code=201)
def create_team(body: TeamCreate):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO teams (name) VALUES (%s) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
                (body.name,),
            )
            team_id = cur.fetchone()["id"]

            cur.execute("DELETE FROM user_team_map WHERE team_id = %s", (team_id,))
            if body.users:
                from psycopg2.extras import execute_values
                execute_values(
                    cur,
                    "INSERT INTO user_team_map (user_name, team_id) VALUES %s ON CONFLICT DO NOTHING",
                    [(u, team_id) for u in body.users],
                )
    return {"id": team_id, "name": body.name, "users": body.users}


@router.delete("/{team_id}", status_code=204)
def delete_team(team_id: int):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM teams WHERE id = %s", (team_id,))
