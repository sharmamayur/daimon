# Daimon

Know who breaks before you ship.

Daimon connects to your Snowflake account and answers: **"If I change this table, which teams and users are affected?"**

It reads from `SNOWFLAKE.ACCOUNT_USAGE.ACCESS_HISTORY` — no query parsing, no instrumentation. Lineage is extracted directly from Snowflake's pre-parsed access records, giving you column-level accuracy for free.

![Lineage graph showing upstream and downstream tables with reader/writer badges](docs/screenshot.png)

---

## Features

- **Lineage graph** — visualize upstream and downstream table dependencies
- **Impact analysis** — click any table to see all downstream tables, users, and teams affected
- **Read/write breakdown** — know who reads a table and who writes to it
- **Team mapping** — map Snowflake users to teams via a simple YAML file or the web UI
- **Self-hosted** — runs entirely in your infrastructure via Docker Compose

## Requirements

- Snowflake Enterprise edition (ACCESS_HISTORY requires Enterprise)
- Docker and Docker Compose
- A Snowflake user with access to `SNOWFLAKE.ACCOUNT_USAGE.ACCESS_HISTORY`

> **Note:** ACCESS_HISTORY has an approximate 3-hour latency. Data synced today reflects queries from ~3 hours ago and earlier.

---

## Quick start

```bash
git clone git@github.com:sharmamayur/daimon.git
cd daimon
cp .env.example .env  # add your Snowflake credentials
docker compose up
```

Open [http://localhost:8000](http://localhost:8000).

---

## Configuration

Copy `.env.example` to `.env` and fill in your values:

```env
SNOWFLAKE_ACCOUNT=your-account-identifier
SNOWFLAKE_USER=your-user
SNOWFLAKE_PRIVATE_KEY_PATH=./snowflake_key.p8
SNOWFLAKE_ROLE=SYSADMIN
SNOWFLAKE_WAREHOUSE=COMPUTE_WH
```

Snowflake authentication uses key-pair auth. [See Snowflake docs](https://docs.snowflake.com/en/user-guide/key-pair-auth) for generating a key pair.

---

## Running a sync

By default, `docker compose up` starts Postgres and the web server. To run a sync:

```bash
# Run once
docker compose --profile sync run sync

# Or from the CLI directly
daimon sync
```

Schedule it via cron, Cloud Run, Lambda, or any job scheduler — it just needs `DATABASE_URL` and your Snowflake credentials.

---

## Mapping users to teams

Create a `teams.yml` file:

```yaml
teams:
  - name: Data Science
    users:
      - alice
      - bob
  - name: Analytics
    users:
      - carol
```

Then seed:

```bash
daimon seed-teams teams.yml
```

You can also manage teams directly in the web UI under **Teams**.

---

## Architecture

```
Snowflake ACCESS_HISTORY
        │
        ▼
  daimon sync (Python)     ← runs on a schedule, anywhere
        │
        ▼
    Postgres               ← packaged in Docker Compose
        │
        ▼
  daimon web (FastAPI)     ← serves API + React UI
```

The sync and web processes are fully decoupled. Run sync on a lightweight scheduled job and keep the web server small.

---

## Development

**Backend (sync):**
```bash
cd sync
pip install -e .
DATABASE_URL=postgresql://... daimon sync
```

**Backend (web):**
```bash
cd web
pip install -e .
DATABASE_URL=postgresql://... uvicorn daimon_web.main:app --reload
```

**Frontend:**
```bash
cd web/frontend
npm install
npm run dev   # proxies /api to localhost:8000
```

---

## Contributing

PRs and issues welcome. See [CONTRIBUTING.md](.github/CONTRIBUTING.md).

---

## License

MIT
