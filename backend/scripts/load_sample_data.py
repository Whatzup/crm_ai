from __future__ import annotations

import argparse
import csv
import os
import re
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any

import psycopg
from psycopg import sql


ROOT_DIR = Path(__file__).resolve().parents[2]
CSV_DIR = ROOT_DIR / "sample-data" / "csv"
IMPORT_ORDER_FILE = CSV_DIR / "00_import_order_and_notes.csv"
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")
INT_PATTERN = re.compile(r"^-?\d+$")
NUMERIC_PATTERN = re.compile(r"^-?\d+(\.\d+)?$")


@dataclass
class ColumnSpec:
    name: str
    pg_type: str


def read_dotenv_value(file_path: Path, key: str) -> str | None:
    if not file_path.exists():
        return None
    for raw_line in file_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == key:
            return v.strip()
    return None


def resolve_database_url(cli_value: str | None) -> str:
    def normalize_url(value: str) -> str:
        return value.replace("postgresql+psycopg://", "postgresql://", 1)

    if cli_value:
        return normalize_url(cli_value)
    env_value = os.getenv("DATABASE_URL")
    if env_value:
        return normalize_url(env_value)
    dotenv_value = read_dotenv_value(ROOT_DIR / ".env", "DATABASE_URL")
    if dotenv_value:
        return normalize_url(dotenv_value)
    raise RuntimeError(
        "DATABASE_URL not found. Pass --database-url or set DATABASE_URL in env/.env."
    )


def infer_type(values: list[str]) -> str:
    non_empty = [value for value in values if value != ""]
    if not non_empty:
        return "TEXT"
    if all(INT_PATTERN.match(value) for value in non_empty):
        return "BIGINT"
    if all(NUMERIC_PATTERN.match(value) for value in non_empty):
        return "NUMERIC(18,6)"
    if all(DATE_PATTERN.match(value) for value in non_empty):
        return "DATE"
    return "TEXT"


def parse_value(raw_value: str, pg_type: str) -> Any:
    if raw_value == "":
        return None
    if pg_type == "BIGINT":
        return int(raw_value)
    if pg_type == "NUMERIC(18,6)":
        return Decimal(raw_value)
    if pg_type == "DATE":
        return date.fromisoformat(raw_value)
    return raw_value


def get_import_files() -> list[Path]:
    ordered_files: list[Path] = []
    with IMPORT_ORDER_FILE.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            file_name = row["file_name"]
            if file_name == "00_import_order_and_notes.csv":
                continue
            ordered_files.append(CSV_DIR / file_name)
    return ordered_files


def build_column_specs(headers: list[str], rows: list[dict[str, str]]) -> list[ColumnSpec]:
    specs: list[ColumnSpec] = []
    for header in headers:
        values = [row.get(header, "") for row in rows]
        specs.append(ColumnSpec(name=header, pg_type=infer_type(values)))
    return specs


def has_unique_primary_key_candidate(header: str, rows: list[dict[str, str]]) -> bool:
    if not header.endswith("_id"):
        return False
    values = [row.get(header, "") for row in rows]
    non_empty = [value for value in values if value != ""]
    return len(non_empty) == len(values) and len(set(non_empty)) == len(non_empty)


def load_csv_into_table(
    conn: psycopg.Connection,
    schema_name: str,
    table_name: str,
    csv_file_path: Path,
    reset_tables: bool,
) -> None:
    with csv_file_path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        rows = list(reader)
        headers = reader.fieldnames or []

    if not headers:
        raise RuntimeError(f"No headers found in {csv_file_path.name}")

    column_specs = build_column_specs(headers, rows)
    primary_key_column = headers[0] if has_unique_primary_key_candidate(headers[0], rows) else None

    with conn.cursor() as cur:
        if reset_tables:
            cur.execute(
                sql.SQL("DROP TABLE IF EXISTS {}.{}").format(
                    sql.Identifier(schema_name),
                    sql.Identifier(table_name),
                )
            )

        column_definitions: list[sql.SQL] = []
        for spec in column_specs:
            definition = sql.SQL("{} {}").format(
                sql.Identifier(spec.name),
                sql.SQL(spec.pg_type),
            )
            if primary_key_column == spec.name:
                definition += sql.SQL(" PRIMARY KEY")
            column_definitions.append(definition)

        create_table_sql = sql.SQL("CREATE TABLE IF NOT EXISTS {}.{} ({})").format(
            sql.Identifier(schema_name),
            sql.Identifier(table_name),
            sql.SQL(", ").join(column_definitions),
        )
        cur.execute(create_table_sql)

        if reset_tables:
            # Table was recreated above, so no need to clear.
            pass
        else:
            cur.execute(
                sql.SQL("TRUNCATE TABLE {}.{}").format(
                    sql.Identifier(schema_name),
                    sql.Identifier(table_name),
                )
            )

        if rows:
            insert_sql = sql.SQL("INSERT INTO {}.{} ({}) VALUES ({})").format(
                sql.Identifier(schema_name),
                sql.Identifier(table_name),
                sql.SQL(", ").join(sql.Identifier(spec.name) for spec in column_specs),
                sql.SQL(", ").join(sql.Placeholder() for _ in column_specs),
            )
            typed_rows = [
                tuple(
                    parse_value(row.get(spec.name, ""), spec.pg_type)
                    for spec in column_specs
                )
                for row in rows
            ]
            cur.executemany(insert_sql, typed_rows)

    conn.commit()
    print(f"Loaded {len(rows)} rows into {schema_name}.{table_name}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Create PostgreSQL tables from sample CSV files.")
    parser.add_argument("--database-url", dest="database_url", help="PostgreSQL connection string.")
    parser.add_argument("--schema", dest="schema_name", default="sample_data", help="Target schema.")
    parser.add_argument(
        "--no-reset",
        action="store_true",
        help="Do not drop/recreate tables. Truncates and reloads instead.",
    )
    args = parser.parse_args()

    database_url = resolve_database_url(args.database_url)
    reset_tables = not args.no_reset
    import_files = get_import_files()

    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            cur.execute(
                sql.SQL("CREATE SCHEMA IF NOT EXISTS {}").format(
                    sql.Identifier(args.schema_name)
                )
            )
        conn.commit()

        for csv_path in import_files:
            table_name = csv_path.stem
            load_csv_into_table(
                conn=conn,
                schema_name=args.schema_name,
                table_name=table_name,
                csv_file_path=csv_path,
                reset_tables=reset_tables,
            )

    print("Sample CSV import completed successfully.")


if __name__ == "__main__":
    main()
