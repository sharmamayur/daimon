from fastapi import APIRouter, HTTPException
from ..db import get_conn

router = APIRouter(prefix="/api/lineage", tags=["lineage"])


@router.get("")
def get_lineage(table: str | None = None, depth: int = 3):
    """
    Return the lineage graph as nodes + edges.
    Optionally scoped to a specific table (fully qualified: DB.SCHEMA.TABLE).
    """
    with get_conn() as conn:
        with conn.cursor() as cur:
            if table:
                parts = table.upper().split(".")
                if len(parts) != 3:
                    raise HTTPException(status_code=400, detail="table must be DB.SCHEMA.TABLE")
                db, schema, tbl = parts

                # Get the seed asset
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

                # BFS outward up to `depth` hops in both directions
                cur.execute(
                    """
                    WITH RECURSIVE upstream AS (
                        SELECT upstream_id AS id, 1 AS depth
                        FROM lineage_edges WHERE downstream_id = %s
                        UNION
                        SELECT e.upstream_id, u.depth + 1
                        FROM lineage_edges e
                        JOIN upstream u ON e.downstream_id = u.id
                        WHERE u.depth < %s
                    ),
                    downstream AS (
                        SELECT downstream_id AS id, 1 AS depth
                        FROM lineage_edges WHERE upstream_id = %s
                        UNION
                        SELECT e.downstream_id, d.depth + 1
                        FROM lineage_edges e
                        JOIN downstream d ON e.upstream_id = d.id
                        WHERE d.depth < %s
                    ),
                    relevant_ids AS (
                        SELECT id FROM upstream
                        UNION SELECT id FROM downstream
                        UNION SELECT %s
                    )
                    SELECT DISTINCT id FROM relevant_ids
                    """,
                    (seed_id, depth, seed_id, depth, seed_id),
                )
                asset_ids = [r["id"] for r in cur.fetchall()]
            else:
                cur.execute("SELECT id FROM assets")
                asset_ids = [r["id"] for r in cur.fetchall()]

            if not asset_ids:
                return {"nodes": [], "edges": []}

            # Fetch nodes with user stats
            cur.execute(
                """
                SELECT
                    a.id,
                    a.database_name,
                    a.schema_name,
                    a.table_name,
                    a.total_queries,
                    a.total_users,
                    a.last_seen,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'user_name', au.user_name,
                                'access_type', au.access_type,
                                'query_count', au.query_count,
                                'team', t.name
                            )
                        ) FILTER (WHERE au.id IS NOT NULL),
                        '[]'
                    ) AS users
                FROM assets a
                LEFT JOIN asset_users au ON au.asset_id = a.id
                LEFT JOIN user_team_map utm ON utm.user_name = au.user_name
                LEFT JOIN teams t ON t.id = utm.team_id
                WHERE a.id = ANY(%s)
                GROUP BY a.id
                """,
                (asset_ids,),
            )
            nodes = cur.fetchall()

            # Fetch edges between relevant nodes only
            cur.execute(
                """
                SELECT
                    e.id,
                    e.upstream_id,
                    e.downstream_id,
                    e.query_count,
                    e.last_seen
                FROM lineage_edges e
                WHERE e.upstream_id = ANY(%s) AND e.downstream_id = ANY(%s)
                """,
                (asset_ids, asset_ids),
            )
            edges = cur.fetchall()

    return {"nodes": [dict(n) for n in nodes], "edges": [dict(e) for e in edges]}
