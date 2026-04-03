from fastapi import APIRouter, HTTPException
from ..db import get_conn

router = APIRouter(prefix="/api/impact", tags=["impact"])


@router.get("")
def get_impact(table: str, depth: int = 5):
    """
    Return all downstream tables affected by a change to `table`,
    with user/team breakdown per affected asset.
    table must be fully qualified: DB.SCHEMA.TABLE
    """
    parts = table.upper().split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=400, detail="table must be DB.SCHEMA.TABLE")
    db, schema, tbl = parts

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id FROM assets
                WHERE database_name = %s AND schema_name = %s AND table_name = %s
                """,
                (db, schema, tbl),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Table not found")
            seed_id = row["id"]

            # Recursive downstream traversal
            cur.execute(
                """
                WITH RECURSIVE downstream AS (
                    SELECT
                        e.downstream_id AS id,
                        1               AS depth,
                        ARRAY[%s]       AS path
                    FROM lineage_edges e
                    WHERE e.upstream_id = %s

                    UNION ALL

                    SELECT
                        e.downstream_id,
                        d.depth + 1,
                        d.path || e.downstream_id
                    FROM lineage_edges e
                    JOIN downstream d ON e.upstream_id = d.id
                    WHERE d.depth < %s
                      AND NOT e.downstream_id = ANY(d.path)
                )
                SELECT DISTINCT id, depth FROM downstream
                """,
                (seed_id, seed_id, depth),
            )
            downstream_rows = cur.fetchall()

            if not downstream_rows:
                return {
                    "source": table,
                    "affected_tables": [],
                    "summary": {"total_tables": 0, "total_users": 0, "total_teams": 0},
                }

            downstream_ids = [r["id"] for r in downstream_rows]
            depth_map = {r["id"]: r["depth"] for r in downstream_rows}

            # Fetch affected assets with user breakdown
            cur.execute(
                """
                SELECT
                    a.id,
                    a.database_name,
                    a.schema_name,
                    a.table_name,
                    a.total_queries,
                    a.total_users,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'user_name',   au.user_name,
                                'access_type', au.access_type,
                                'query_count', au.query_count,
                                'team',        t.name
                            )
                        ) FILTER (WHERE au.id IS NOT NULL),
                        '[]'
                    ) AS users,
                    COUNT(DISTINCT au.user_name) FILTER (WHERE au.access_type = 'read')  AS reader_count,
                    COUNT(DISTINCT au.user_name) FILTER (WHERE au.access_type = 'write') AS writer_count,
                    COUNT(DISTINCT t.id)                                                  AS team_count
                FROM assets a
                LEFT JOIN asset_users au  ON au.asset_id   = a.id
                LEFT JOIN user_team_map utm ON utm.user_name = au.user_name
                LEFT JOIN teams t         ON t.id = utm.team_id
                WHERE a.id = ANY(%s)
                GROUP BY a.id
                """,
                (downstream_ids,),
            )
            assets = cur.fetchall()

    affected = []
    for a in assets:
        row = dict(a)
        row["depth"] = depth_map[row["id"]]
        affected.append(row)

    affected.sort(key=lambda x: x["depth"])

    all_users  = {u["user_name"] for a in affected for u in a["users"]}
    all_teams  = {u["team"] for a in affected for u in a["users"] if u["team"]}

    return {
        "source": table,
        "affected_tables": affected,
        "summary": {
            "total_tables": len(affected),
            "total_users":  len(all_users),
            "total_teams":  len(all_teams),
        },
    }
