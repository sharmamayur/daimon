"""
Seed teams and user→team mappings from a YAML file.

Example YAML:
  teams:
    - name: Data Science
      users:
        - alice
        - bob
    - name: Analytics
      users:
        - carol
"""
import logging
import yaml

from .db import get_conn

logger = logging.getLogger(__name__)


def seed(path: str):
    with open(path) as f:
        config = yaml.safe_load(f)

    teams = config.get("teams", [])

    with get_conn() as conn:
        with conn.cursor() as cur:
            for team in teams:
                name  = team["name"]
                users = team.get("users", [])

                # Upsert team
                cur.execute(
                    """
                    INSERT INTO teams (name)
                    VALUES (%s)
                    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                    RETURNING id
                    """,
                    (name,),
                )
                team_id = cur.fetchone()[0]

                # Replace user mappings for this team
                cur.execute("DELETE FROM user_team_map WHERE team_id = %s", (team_id,))

                if users:
                    from psycopg2.extras import execute_values
                    execute_values(
                        cur,
                        "INSERT INTO user_team_map (user_name, team_id) VALUES %s ON CONFLICT DO NOTHING",
                        [(u, team_id) for u in users],
                    )

                logger.info("Seeded team '%s' with %d users", name, len(users))
