"""The database connection pool, against pretend connections. Run: python -m tests.test_ports_storage"""

import os
import threading
import time
from contextlib import contextmanager
from unittest.mock import patch

from tests import fakes

import psycopg2

from src.storage import BodhiStorage


class Server:
    """Hands out connections and counts them."""

    def __init__(self):
        self.made, self.open, self.peak = [], 0, 0
        self.lock = threading.Lock()
        self.up, self.work = True, 0.0

    def connect(self, *_a, **_k):
        if not self.up:
            raise psycopg2.OperationalError("could not connect")
        with self.lock:
            self.open += 1
            self.peak = max(self.peak, self.open)
            self.made.append(conn := Connection(self))
        return conn


class Connection:
    def __init__(self, server):
        self.server, self.closed, self.dropped, self.autocommit = server, 0, False, False

    def cursor(self, **_k):
        return Cursor(self)

    def close(self):
        if not self.closed:
            self.closed = 1
            with self.server.lock:
                self.server.open -= 1


class Cursor:
    rowcount = 1

    def __init__(self, conn):
        self.conn = conn

    def __enter__(self):
        return self

    def __exit__(self, *_a):
        pass

    def execute(self, sql, args=()):
        assert self.conn.autocommit and not self.conn.closed
        if self.conn.dropped:
            raise psycopg2.OperationalError("server closed the connection unexpectedly")
        if sql == "bad":
            raise psycopg2.ProgrammingError("syntax error")
        if sql == "die":
            self.conn.close()
            raise psycopg2.OperationalError("server closed the connection unexpectedly")
        if sql != "SELECT 1":
            time.sleep(self.conn.server.work)

    def fetchone(self):
        return {"id": "s"}


@contextmanager
def pool(size: int):
    server = Server()
    with patch("psycopg2.connect", server.connect), patch.dict(os.environ, {"DB_POOL_MAX": str(size)}):
        yield BodhiStorage("postgresql://test.invalid/none"), server


def in_threads(n: int, work) -> list:
    """Run `work` in n threads at once; the errors they raised."""
    errors = []

    def run():
        try:
            work()
        except Exception as exc:  # noqa: BLE001
            errors.append(exc)

    threads = [threading.Thread(target=run) for _ in range(n)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(20)
    assert not any(t.is_alive() for t in threads), "a caller is still waiting for a connection"
    return errors


def fails(db, sql, kind):
    try:
        db._run(sql)
    except kind:
        return
    raise AssertionError(f"{sql!r} should have raised {kind.__name__}")


def test_threads_that_end_leave_nothing_behind():
    with pool(2) as (db, server):
        for _ in range(10):
            assert in_threads(1, lambda: db.get_session("s")) == []
        assert len(server.made) == 1


def test_the_pool_is_bounded_and_callers_wait():
    with pool(3) as (db, server):
        server.work = 0.05
        assert in_threads(12, lambda: db.mark_ended("s")) == []
        assert server.peak == 3
        in_threads(12, lambda: db.mark_ended("s"))
        assert len(server.made) == 3, "idle connections are kept, not redialled"


def test_a_connection_comes_back_after_an_error():
    with pool(1) as (db, server):
        for _ in range(3):
            fails(db, "bad", psycopg2.ProgrammingError)
        assert in_threads(1, lambda: db.mark_ended("s")) == [] and len(server.made) == 1


def test_a_dead_connection_is_replaced():
    with pool(1) as (db, server):
        db.mark_ended("s")
        server.made[0].dropped = True          # while idle
        db.mark_ended("s")
        assert len(server.made) == 2 and server.open == 1
        fails(db, "die", psycopg2.OperationalError)   # in the middle of a query
        db.mark_ended("s")
        assert len(server.made) == 3 and server.open == 1


def test_a_failed_dial_does_not_use_up_a_slot():
    with pool(1) as (db, server):
        server.up = False
        for _ in range(3):
            fails(db, "x", psycopg2.OperationalError)
        server.up = True
        assert in_threads(1, lambda: db.mark_ended("s")) == []


def test_close_shuts_every_connection():
    with pool(2) as (db, server):
        with db._cursor():
            db.mark_ended("s")
            db.close()
            assert server.open == 1
        assert server.open == 0


if __name__ == "__main__":
    fakes.run_all(globals())
