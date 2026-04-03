import os
import psycopg2
from psycopg2.extras import execute_values


def get_conn():
    return psycopg2.connect(os.environ["DATABASE_URL"])


def upsert_asset(cur, database_name: str, schema_name: str, table_name: str) -> int:
    cur.execute(
        """
        INSERT INTO assets (database_name, schema_name, table_name)
        VALUES (%s, %s, %s)
        ON CONFLICT (database_name, schema_name, table_name) DO UPDATE
            SET database_name = EXCLUDED.database_name
        RETURNING id
        """,
        (database_name, schema_name, table_name),
    )
    return cur.fetchone()[0]


def upsert_lineage_edge(cur, upstream_id: int, downstream_id: int, last_seen):
    cur.execute(
        """
        INSERT INTO lineage_edges (upstream_id, downstream_id, query_count, last_seen)
        VALUES (%s, %s, 1, %s)
        ON CONFLICT (upstream_id, downstream_id) DO UPDATE
            SET query_count = lineage_edges.query_count + 1,
                last_seen   = EXCLUDED.last_seen
        """,
        (upstream_id, downstream_id, last_seen),
    )


def upsert_asset_user(cur, asset_id: int, user_name: str, access_type: str, last_seen):
    cur.execute(
        """
        INSERT INTO asset_users (asset_id, user_name, access_type, query_count, last_seen)
        VALUES (%s, %s, %s, 1, %s)
        ON CONFLICT (asset_id, user_name, access_type) DO UPDATE
            SET query_count = asset_users.query_count + 1,
                last_seen   = EXCLUDED.last_seen
        """,
        (asset_id, user_name, access_type, last_seen),
    )


def refresh_asset_stats(cur):
    cur.execute(
        """
        UPDATE assets a
        SET
            total_queries = sub.total_queries,
            total_users   = sub.total_users,
            last_seen     = sub.last_seen
        FROM (
            SELECT
                asset_id,
                SUM(query_count)                    AS total_queries,
                COUNT(DISTINCT user_name)           AS total_users,
                MAX(last_seen)                      AS last_seen
            FROM asset_users
            GROUP BY asset_id
        ) sub
        WHERE a.id = sub.asset_id
        """
    )
