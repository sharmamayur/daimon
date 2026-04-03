import os
import logging
from datetime import datetime, timedelta, timezone

import snowflake.connector

from .db import get_conn, upsert_asset, upsert_lineage_edge, upsert_asset_user, refresh_asset_stats

logger = logging.getLogger(__name__)

# ACCESS_HISTORY has ~3hr latency — look back further to avoid gaps
LOOKBACK_HOURS = int(os.environ.get("DAIMON_LOOKBACK_HOURS", 24))


def _snowflake_conn():
    return snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user=os.environ["SNOWFLAKE_USER"],
        private_key_file=os.environ["SNOWFLAKE_PRIVATE_KEY_PATH"],
        role=os.environ.get("SNOWFLAKE_ROLE"),
        warehouse=os.environ.get("SNOWFLAKE_WAREHOUSE"),
    )


ACCESS_HISTORY_SQL = """
SELECT
    ah.query_start_time,
    ah.user_name,
    ah.base_objects_accessed,
    ah.direct_objects_accessed,
    ah.objects_modified
FROM SNOWFLAKE.ACCOUNT_USAGE.ACCESS_HISTORY ah
WHERE ah.query_start_time >= DATEADD('hour', -{lookback}, CURRENT_TIMESTAMP())
  AND ah.query_start_time  < DATEADD('hour', -3, CURRENT_TIMESTAMP())
ORDER BY ah.query_start_time
""".format(lookback=LOOKBACK_HOURS)


def _parse_object(obj: dict) -> tuple[str, str, str] | None:
    """Return (database, schema, table) or None if not a base table."""
    if obj.get("objectDomain", "").upper() not in ("TABLE", "VIEW", "MATERIALIZED VIEW"):
        return None
    loc = obj.get("objectName", "")
    parts = loc.split(".")
    if len(parts) != 3:
        return None
    return parts[0].upper(), parts[1].upper(), parts[2].upper()


def sync(since: datetime | None = None):
    lookback = since or (datetime.now(timezone.utc) - timedelta(hours=LOOKBACK_HOURS))
    logger.info("Starting sync, lookback to %s", lookback.isoformat())

    sf_conn = _snowflake_conn()
    pg_conn = get_conn()

    try:
        cur_sf = sf_conn.cursor(snowflake.connector.DictCursor)
        cur_sf.execute(ACCESS_HISTORY_SQL)

        rows_processed = 0

        with pg_conn:
            cur_pg = pg_conn.cursor()

            for row in cur_sf:
                query_time = row["QUERY_START_TIME"]
                user_name  = row["USER_NAME"]

                reads    = row["BASE_OBJECTS_ACCESSED"] or []
                directs  = row["DIRECT_OBJECTS_ACCESSED"] or []
                modified = row["OBJECTS_MODIFIED"] or []

                # Collect upstream (read) assets
                read_objects = {_parse_object(o) for o in reads + directs if _parse_object(o)}
                # Collect downstream (write) assets
                write_objects = {_parse_object(o) for o in modified if _parse_object(o)}

                # Upsert all assets and record user access
                asset_ids: dict[tuple, int] = {}

                for obj in read_objects:
                    aid = upsert_asset(cur_pg, *obj)
                    asset_ids[obj] = aid
                    upsert_asset_user(cur_pg, aid, user_name, "read", query_time)

                for obj in write_objects:
                    aid = upsert_asset(cur_pg, *obj)
                    asset_ids[obj] = aid
                    upsert_asset_user(cur_pg, aid, user_name, "write", query_time)

                # Lineage: each read object is upstream of each write object
                for src in read_objects:
                    for dst in write_objects:
                        if src != dst:
                            upsert_lineage_edge(
                                cur_pg,
                                asset_ids[src],
                                asset_ids[dst],
                                query_time,
                            )

                rows_processed += 1

            refresh_asset_stats(cur_pg)

        logger.info("Sync complete — %d ACCESS_HISTORY rows processed", rows_processed)

    finally:
        sf_conn.close()
        pg_conn.close()
