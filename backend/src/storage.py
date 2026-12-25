"""Postgres: the permanent record (profiles, finished sessions, reports).
Live sessions are in Redis, see cache.py."""

import json
import os
import threading
import uuid

import psycopg2
import psycopg2.extras
import psycopg2.pool

# Additive only. This runs on every boot against a live database that also holds
# tables from older versions, so nothing here may drop, rename or rewrite.
_DDL = """
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_user_id        TEXT,
    resume_raw_text      TEXT NOT NULL,
    professional_summary JSONB NOT NULL,
    created_at           TIMESTAMPTZ DEFAULT NOW(),
    updated_at           TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS clerk_user_id TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS resume_file_content BYTEA;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS resume_file_name TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS experience_level TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_clerk_user_id
    ON user_profiles(clerk_user_id) WHERE clerk_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
    id              TEXT PRIMARY KEY,
    candidate_name  TEXT NOT NULL,
    target_company  TEXT NOT NULL,
    target_role     TEXT NOT NULL,
    clerk_user_id   TEXT,
    user_profile_id UUID,
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    overall_score   REAL,
    summary         TEXT,
    report_data     JSONB
);
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS clerk_user_id TEXT;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS report_data JSONB;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'interview';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS title TEXT;
CREATE INDEX IF NOT EXISTS idx_sessions_clerk_user ON sessions(clerk_user_id, started_at DESC);
"""


class BodhiStorage:
    """Thin wrapper around psycopg2. Every method blocks: call from a sync route
    or through asyncio.to_thread."""

    def __init__(self, database_url: str):
        # A psycopg2 connection is not thread-safe, so each thread keeps its own,
        # borrowed from this pool. DB_POOL_MAX must be >= the worker thread count.
        self._pool = psycopg2.pool.ThreadedConnectionPool(
            minconn=1,
            maxconn=int(os.getenv("DB_POOL_MAX", "40")),
            dsn=database_url,
            keepalives=1, keepalives_idle=30, keepalives_interval=10, keepalives_count=5,
        )
        self._local = threading.local()

    def _cursor(self, **kw):
        """A cursor on this thread's connection, replacing it if the server dropped it."""
        conn = getattr(self._local, "conn", None)
        if conn is not None:
            try:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
            except Exception:
                self._pool.putconn(conn, close=True)
                conn = None
        if conn is None:
            conn = self._pool.getconn()
            conn.autocommit = True
            self._local.conn = conn
        return conn.cursor(**kw)

    def _one(self, sql: str, args: tuple) -> dict | None:
        with self._cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(sql, args)
            row = cur.fetchone()
        return dict(row) if row else None

    def _run(self, sql: str, args: tuple = ()) -> int:
        with self._cursor() as cur:
            cur.execute(sql, args)
            return cur.rowcount

    def init_tables(self) -> None:
        self._run(_DDL)

    def close(self) -> None:
        self._pool.closeall()

    # ── Sessions ──────────────────────────────────────────────────

    def create_session(self, session_id: str, *, kind: str, title: str, name: str,
                       company: str, role: str, clerk_user_id: str) -> None:
        self._run(
            "INSERT INTO sessions (id, kind, title, candidate_name, target_company, target_role, clerk_user_id) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (session_id, kind, title, name, company, role, clerk_user_id),
        )

    def mark_ended(self, session_id: str) -> None:
        self._run("UPDATE sessions SET ended_at = COALESCE(ended_at, NOW()) WHERE id = %s", (session_id,))

    def save_report(self, session_id: str, score: float | None, summary: str, report: dict) -> None:
        self._run(
            "UPDATE sessions SET ended_at = COALESCE(ended_at, NOW()), overall_score = %s, summary = %s, report_data = %s "
            "WHERE id = %s",
            (score, summary, json.dumps(report), session_id),
        )

    def get_session(self, session_id: str) -> dict | None:
        return self._one("SELECT * FROM sessions WHERE id = %s", (session_id,))

    def history(self, clerk_user_id: str, limit: int = 50) -> list[dict]:
        with self._cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                "SELECT id, kind, title, target_company AS company, target_role AS role, started_at, ended_at, "
                # Reports written before the rebuild stored a 1-5 composite here and the percentage in the JSON.
                "COALESCE((report_data->>'overall_score')::real, (report_data->>'overall_score_pct')::real) AS score, "
                "report_data IS NOT NULL AS has_report "
                "FROM sessions WHERE clerk_user_id = %s ORDER BY started_at DESC LIMIT %s",
                (clerk_user_id, limit),
            )
            return [dict(r) for r in cur.fetchall()]

    # ── Profiles ──────────────────────────────────────────────────

    def get_profile(self, clerk_user_id: str) -> dict:
        """The user's profile row, created empty on first sight."""
        sql = (
            "SELECT user_id::text, professional_summary, resume_file_name, full_name, experience_level, "
            "resume_raw_text <> '' AS has_resume FROM user_profiles WHERE clerk_user_id = %s"
        )
        row = self._one(sql, (clerk_user_id,))
        if row is None:
            self._run(
                "INSERT INTO user_profiles (clerk_user_id, resume_raw_text, professional_summary) VALUES (%s, '', '{}') "
                "ON CONFLICT DO NOTHING",
                (clerk_user_id,),
            )
            row = self._one(sql, (clerk_user_id,))
        return row

    def update_profile(self, clerk_user_id: str, full_name: str | None, experience_level: str | None) -> None:
        self.get_profile(clerk_user_id)
        self._run(
            "UPDATE user_profiles SET full_name = COALESCE(%s, full_name), "
            "experience_level = COALESCE(%s, experience_level), updated_at = NOW() WHERE clerk_user_id = %s",
            (full_name, experience_level, clerk_user_id),
        )

    def save_resume(self, clerk_user_id: str, raw_text: str, parsed: dict, file_bytes: bytes, filename: str) -> None:
        self.get_profile(clerk_user_id)
        self._run(
            "UPDATE user_profiles SET resume_raw_text = %s, professional_summary = %s, resume_file_content = %s, "
            "resume_file_name = %s, full_name = COALESCE(NULLIF(full_name, ''), %s), updated_at = NOW() WHERE clerk_user_id = %s",
            (raw_text, json.dumps(parsed), file_bytes, filename, parsed.get("full_name"), clerk_user_id),
        )

    def delete_resume(self, clerk_user_id: str) -> None:
        self._run(
            "UPDATE user_profiles SET resume_raw_text = '', professional_summary = '{}', resume_file_content = NULL, "
            "resume_file_name = NULL, updated_at = NOW() WHERE clerk_user_id = %s",
            (clerk_user_id,),
        )


def new_id() -> str:
    return uuid.uuid4().hex
