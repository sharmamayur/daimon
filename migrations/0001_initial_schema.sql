-- depends:

CREATE TABLE IF NOT EXISTS teams (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_team_map (
    user_name   TEXT NOT NULL,
    team_id     INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    PRIMARY KEY (user_name, team_id)
);

CREATE TABLE IF NOT EXISTS assets (
    id              SERIAL PRIMARY KEY,
    database_name   TEXT NOT NULL,
    schema_name     TEXT NOT NULL,
    table_name      TEXT NOT NULL,
    total_queries   INTEGER NOT NULL DEFAULT 0,
    total_users     INTEGER NOT NULL DEFAULT 0,
    last_seen       TIMESTAMPTZ,
    UNIQUE (database_name, schema_name, table_name)
);

CREATE TABLE IF NOT EXISTS lineage_edges (
    id              SERIAL PRIMARY KEY,
    upstream_id     INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    downstream_id   INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    query_count     INTEGER NOT NULL DEFAULT 1,
    last_seen       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (upstream_id, downstream_id)
);

CREATE TABLE IF NOT EXISTS asset_users (
    id          SERIAL PRIMARY KEY,
    asset_id    INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    user_name   TEXT NOT NULL,
    access_type TEXT NOT NULL CHECK (access_type IN ('read', 'write')),
    query_count INTEGER NOT NULL DEFAULT 1,
    last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (asset_id, user_name, access_type)
);

CREATE INDEX IF NOT EXISTS idx_lineage_upstream   ON lineage_edges(upstream_id);
CREATE INDEX IF NOT EXISTS idx_lineage_downstream ON lineage_edges(downstream_id);
CREATE INDEX IF NOT EXISTS idx_asset_users_asset  ON asset_users(asset_id);
CREATE INDEX IF NOT EXISTS idx_user_team_user     ON user_team_map(user_name);
