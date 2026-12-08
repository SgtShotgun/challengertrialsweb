import os
import mysql.connector
from dotenv import load_dotenv
from pathlib import Path

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
ENV_PATH = BASE_DIR / ".env"

def get_connection():
    return mysql.connector.connect(
        host=os.getenv("host"),
        user=os.getenv("user"),
        port=int(os.getenv("port", 3306)),
        password=os.getenv("password"),
        database=os.getenv("database"),
    )


def fetch_all(query, params=None):
    conn = get_connection()

    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())
        rows = cursor.fetchall()
        cursor.close()
        return rows

    finally:
        conn.close()

def fetch_all(conn, query: str):
    # dictionary=True -> avoids tuple unpacking, gives you clean dicts like:
    cursor = conn.cursor(dictionary=True)
    cursor.execute(query)
    rows = cursor.fetchall()
    cursor.close()
    conn.commit()
    return rows

def fetch_active_teams(conn):
    return fetch_all(conn, """
        SELECT team_id, display_name, color, score
        FROM active_teams
        ORDER BY score DESC
    """)

def fetch_active_participants(conn):
    return fetch_all(conn, """
        SELECT participant_uuid, team_id, ign, score
        FROM active_participants
        ORDER BY score DESC
    """)

def fetch_in_game_teams(conn):
    return fetch_all(conn, """
        SELECT team_id, session_id, game_score
        FROM in_game_teams
        ORDER BY game_score DESC
    """)

def fetch_in_game_participants(conn):
    return fetch_all(conn, """
        SELECT participant_uuid, session_id, game_score
        FROM in_game_participants
        ORDER BY game_score DESC
    """)

def fetch_current_event(conn):
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, plain_display_name, component_display_name,
        event_date, created_at, modified_at,
        started_at, ended_at, winner_team_id,
        canonical, standings_version
        FROM event_info
        WHERE canonical = TRUE AND started_at IS NOT NULL
        ORDER BY CASE WHEN ended_at IS NULL THEN 0 ELSE 1
        END, started_at DESC LIMIT 1
    """)

    event = cursor.fetchall()
    cursor.close()

def fetch_previous_events(conn, current_event_id=None):
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, plain_display_name, component_display_name,
        event_date, started_at, ended_at, winner_team_id,
        standings_version
        FROM event_info WHERE canonical = TRUE AND (%s IS NULL OR id != %s)
        ORDER BY event_date DESC, started_at DESC
    """, (current_event_id, current_event_id))

    events = cursor.fetchall()
    cursor.close()

    return events

def fetch_active_version(conn):
    cursor = conn.cursor()
    cursor.execute("SELECT active_version FROM system_state WHERE id = 1")
    (version,) = cursor.fetchone()
    cursor.close()
    # without this line, you will keep reading the same snapshot and no changes will be reflected in the display
    conn.commit()
    return version