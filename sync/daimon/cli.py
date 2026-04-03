import logging
import click

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


@click.group()
def cli():
    """Daimon — Snowflake lineage & impact analysis."""


@cli.command()
def sync():
    """Pull ACCESS_HISTORY from Snowflake and populate the database."""
    from .snowflake_sync import sync as run_sync
    run_sync()


@cli.command("seed-teams")
@click.argument("path", default="teams.yml", type=click.Path(exists=True))
def seed_teams(path: str):
    """Seed teams and user mappings from a YAML file."""
    from .seed_teams import seed
    seed(path)
