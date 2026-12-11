import os
from pathlib import Path
from decimal import Decimal
import mysql.connector
from dotenv import load_dotenv


# ============================================================
# ENVIRONMENT CONFIGURATION
# ============================================================

# Load the .env file located in the same directory as database.py
BASE_DIR = Path(__file__).resolve().parent
ENV_PATH = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH)

def get_connection():

    required_variables = [
        "host",
        "user",
        "port",
        "password",
        "database"
    ]

    missing = [
        variable
        for variable in required_variables
        if os.getenv(variable) is None
    ]

    if missing:
        raise RuntimeError(
            f"Missing database environment variables: {', '.join(missing)}"
        )
    
    return mysql.connector.connect(
        host=os.getenv("host"),
        user=os.getenv("user"),
        port=int(os.getenv("port", 3306)),
        password=os.getenv("password"),
        database=os.getenv("database"),
    )


# ============================================================
# GENERIC QUERY HELPERS
# ============================================================

def fetch_all(conn, query: str, params=()):
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(query, params)
        return cursor.fetchall()

    finally:
        cursor.close()


def fetch_one(conn, query: str, params=()):
    """
    Executes a SELECT query and returns one row as a dictionary.
    Returns None if no row is found.
    """

    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(query, params)
        return cursor.fetchone()

    finally:
        cursor.close()


# ============================================================
# EVENT INFORMATION
# ============================================================

def fetch_current_event(conn):
    query = """
        SELECT
            id,
            plain_display_name,
            component_display_name,
            event_date,
            created_at,
            modified_at,
            started_at,
            ended_at,
            winner_team_id,
            canonical,
            standings_version

        FROM event_info

        WHERE canonical = TRUE

        ORDER BY
            (
                id = (
                    SELECT active_event_id
                    FROM system_state
                    WHERE id = 1
                )
            ) DESC,
            event_date DESC,
            started_at DESC,
            created_at DESC

        LIMIT 1
    """

    return fetch_one(conn, query)

def fetch_system_state(conn):
    query = """
        SELECT
            active_event_id
        FROM system_state
        WHERE id = 1
    """
    return fetch_one(conn, query)

def fetch_event_settings(conn):
    query = """
        SELECT
            active_event_id,
            current_game_number,
            max_games
        FROM system_state
        WHERE id = 1
    """

    return fetch_one(conn, query)

def fetch_active_canonical_event(conn, active_event_id):
    if active_event_id is None:
        return None

    query = """
        SELECT
            id,
            plain_display_name,
            component_display_name,
            event_date,
            created_at,
            modified_at,
            started_at,
            ended_at,
            winner_team_id,
            canonical,
            standings_version
        FROM event_info
        WHERE id = %s
          AND canonical = TRUE
        LIMIT 1
    """

    return fetch_one(conn, query, (active_event_id,))

def fetch_previous_events(conn, current_event_id=None):
    query = """
        SELECT
            id,
            plain_display_name,
            component_display_name,
            event_date,
            created_at,
            started_at,
            ended_at,
            winner_team_id,
            standings_version

        FROM event_info

        WHERE canonical = TRUE
          AND (%s IS NULL OR id != %s)

        ORDER BY
            event_date DESC,
            started_at DESC,
            created_at DESC
    """

    return fetch_all(
        conn,
        query,
        (current_event_id, current_event_id)
    )


def fetch_event_teams(conn, event_id):
    query = """
        SELECT
            event_id,
            team_id,
            display_name,
            color

        FROM event_teams

        WHERE event_id = %s

        ORDER BY display_name ASC
    """

    return fetch_all(conn, query, (event_id,))


def fetch_event_participants(conn, event_id):
    query = """
        SELECT
            ep.event_id,
            ep.participant_uuid,
            ep.team_id,
            ep.substitute,
            p.ign

        FROM event_participants ep

        JOIN all_players p
            ON p.uuid = ep.participant_uuid

        WHERE ep.event_id = %s

        ORDER BY p.ign ASC
    """

    return fetch_all(conn, query, (event_id,))


def fetch_event_game_sessions(conn, event_id):
    query = """
        SELECT
            id,
            event_id,
            game_type,
            multiplier,
            start_time
        FROM game_sessions
        WHERE event_id = %s
          AND session_undone = FALSE
        ORDER BY
            start_time ASC,
            id ASC
    """

    return fetch_all(conn, query, (event_id,))


def fetch_event_score_events(conn, event_id):
    """
    Retrieves score events belonging to an event.

    Includes:
    - Scores attached to valid, non-undone game sessions.
    - Staff adjustments with a NULL session_id.

    Excludes scores attached to undone sessions.
    """

    query = """
        SELECT
            se.id,
            se.source_type,
            se.session_id,
            se.event_id,
            se.participant_uuid,
            se.team_id,
            se.points_base,
            se.reason,
            se.created_at,

            gs.game_type,
            gs.multiplier,

            p.ign

        FROM score_events se

        LEFT JOIN game_sessions gs
            ON gs.id = se.session_id

        LEFT JOIN all_players p
            ON p.uuid = se.participant_uuid

        WHERE se.event_id = %s
          AND (
              se.session_id IS NULL
              OR gs.session_undone = FALSE
          )

        ORDER BY
            se.created_at ASC,
            se.id ASC
    """

    return fetch_all(conn, query, (event_id,))

def fetch_player_event_scores(conn, event_id):
    """
    Returns every participant's unmultiplied individual score
    for one event, along with the event's average score.

    Participants with no score events are included with a score of 0.
    """

    participants = fetch_event_participants(conn, event_id)
    score_events = fetch_event_score_events(conn, event_id)

    # Initialize every event participant at zero.
    player_scores = {}

    for participant in participants:
        uuid = str(participant["participant_uuid"])

        player_scores[uuid] = {
            "score": Decimal("0"),
            "ign": participant["ign"],
            "team_id": participant["team_id"]
        }

    # Add individual score events without applying multipliers.
    for row in score_events:
        uuid = row["participant_uuid"]

        if uuid is None:
            continue

        player_key = str(uuid)

        if player_key not in player_scores:
            continue

        player_scores[player_key]["score"] += Decimal(
            str(row["points_base"])
        )

    # Calculate the average across all event participants,
    # including participants whose score is zero.
    event_average = calculate_event_average([
        player["score"]
        for player in player_scores.values()
    ])

    return player_scores, event_average

def fetch_event_team_standings(conn, event_id):
    query = """
        SELECT
            et.team_id,
            et.display_name,
            et.color,
            COUNT(DISTINCT ep.participant_uuid) AS participant_count

        FROM event_teams et

        INNER JOIN event_participants ep
            ON ep.team_id = et.team_id
            AND ep.event_id = et.event_id

        WHERE et.event_id = %s

        GROUP BY
            et.team_id,
            et.display_name,
            et.color

        ORDER BY et.display_name
    """

    return fetch_all(conn, query, (event_id,))


# ============================================================
# ACTIVE STANDINGS
# ============================================================

def fetch_active_teams(conn, event_id):
    query = """
        SELECT DISTINCT
            at.team_id,
            at.display_name,
            at.color,
            at.score

        FROM active_teams at

        INNER JOIN event_participants ep
            ON ep.team_id = at.team_id

        WHERE ep.event_id = %s

        ORDER BY at.score DESC
    """

    return fetch_all(conn, query, (event_id,))

def fetch_active_participants(conn, event_id):
    query = """
        SELECT
            ap.participant_uuid,
            ap.team_id,
            ap.ign,
            ap.score

        FROM active_participants ap

        INNER JOIN event_participants ep
            ON ep.participant_uuid = ap.participant_uuid
            AND ep.event_id = %s

        ORDER BY ap.score DESC
    """

    return fetch_all(conn, query, (event_id,))

# ============================================================
# IN-GAME STANDINGS
# ============================================================

def fetch_in_game_teams(conn, event_id):
    query = """
        SELECT
            ig.team_id,
            ig.session_id,
            ig.game_score,
            at.display_name,
            at.color

        FROM in_game_teams ig

        JOIN active_teams at
            ON at.team_id = ig.team_id

        WHERE EXISTS (
            SELECT 1
            FROM event_participants ep
            WHERE ep.event_id = %s
              AND ep.team_id = ig.team_id
        )

        ORDER BY ig.game_score DESC
    """

    return fetch_all(conn, query, (event_id,))


def fetch_in_game_participants(conn, event_id):
    query = """
        SELECT
            ig.participant_uuid,
            ig.session_id,
            ig.game_score,
            ap.team_id,
            ap.ign

        FROM in_game_participants ig

        JOIN active_participants ap
            ON ap.participant_uuid = ig.participant_uuid

        INNER JOIN event_participants ep
            ON ep.participant_uuid = ig.participant_uuid
            AND ep.event_id = %s

        ORDER BY ig.game_score DESC
    """

    return fetch_all(conn, query, (event_id,))

# ============================================================
# LIVE STANDINGS SELECTION
# ============================================================

def fetch_live_standings(conn):
    system_state = fetch_system_state(conn)

    if system_state is None:
        return {
            "status": "no_event",
            "event": None,
            "score_type": None,
            "teams": [],
            "participants": []
        }

    active_event_id = system_state["active_event_id"]

    # Check whether the active event is canonical.
    if active_event_id is not None:
        event = fetch_active_canonical_event(
            conn,
            active_event_id
        )

        if event is not None:
            in_game_participants = fetch_in_game_participants(conn, event["id"])

            if in_game_participants:
                return {
                    "status": "live",
                    "event": event,
                    "score_type": "in_game",
                    "teams": fetch_in_game_teams(conn, event["id"]),
                    "participants": in_game_participants
                }

            return {
                "status": "live",
                "event": event,
                "score_type": "active",
                "teams": fetch_active_teams(conn, event["id"]),
                "participants": fetch_active_participants(conn, event["id"])
            }

    # No active canonical event: use the existing event-selection logic.
    event = fetch_current_event(conn)

    if event is None:
        return {
            "status": "no_event",
            "event": None,
            "score_type": None,
            "teams": [],
            "participants": []
        }

    return {
        "status": "under_construction",
        "event": event,
        "score_type": None,
        "teams": fetch_event_teams(conn, event["id"]),
        "participants": fetch_event_participants(conn, event["id"])
    }

# ============================================================
# PLAYER STATISTICS
# ============================================================

def fetch_completed_events(conn):
    """
    Returns all completed canonical events.
    An event is considered completed when ended_at is not NULL.
    """

    query = """
        SELECT
            id,
            plain_display_name,
            event_date,
            ended_at,
            winner_team_id

        FROM event_info

        WHERE canonical = TRUE
          AND ended_at IS NOT NULL

        ORDER BY event_date DESC, ended_at DESC
    """

    return fetch_all(conn, query)



def fetch_player_statistics(conn):
    """
    Returns player profiles from completed canonical events.

    Includes:
    - Existing player statistics
    - Unique teams represented
    - Winning events
    """

    # Existing player statistics.
    query = """
        SELECT
            p.uuid,
            p.ign AS name,

            COUNT(DISTINCT ep.event_id) AS events,

            COUNT(
                DISTINCT CASE
                    WHEN ei.winner_team_id IS NOT NULL
                     AND ep.team_id = ei.winner_team_id
                    THEN ep.event_id
                    ELSE NULL
                END
            ) AS won

        FROM event_participants ep

        INNER JOIN event_info ei
            ON ei.id = ep.event_id

        INNER JOIN all_players p
            ON p.uuid = ep.participant_uuid

        WHERE ei.canonical = TRUE
          AND ei.ended_at IS NOT NULL

        GROUP BY
            p.uuid,
            p.ign

        ORDER BY p.ign ASC
    """

    players = fetch_all(conn, query)

    # Retrieve completed events for individual score calculations.
    completed_events = fetch_completed_events(conn)

    # Store each player's event history and rank calculations.
    player_scores = {}
    player_event_ranks = {}
    player_score_totals = {}

    for event in completed_events:
        event_id = event["id"]

        event_players, event_average = fetch_player_event_scores(
            conn,
            event_id
        )

        for uuid, player_data in event_players.items():
            score = player_data["score"]

            event_rank = calculate_player_event_rank(
                score,
                event_average
            )

            player_scores.setdefault(uuid, []).append({
                "event_id": event_id,
                "event": event["plain_display_name"],
                "team_id": player_data["team_id"],
                "score": score,
                "rank": event_rank
            })

            player_event_ranks.setdefault(uuid, []).append(
                event_rank
            )

            player_score_totals[uuid] = (
                player_score_totals.get(uuid, Decimal("0")) + score
            )

    # Retrieve every unique team each player has represented.
    teams_query = """
        SELECT DISTINCT
            ep.participant_uuid AS uuid,
            ep.team_id

        FROM event_participants ep

        INNER JOIN event_info ei
            ON ei.id = ep.event_id

        WHERE ei.canonical = TRUE
          AND ei.ended_at IS NOT NULL
          AND ep.team_id IS NOT NULL
    """

    team_rows = fetch_all(conn, teams_query)

    # Retrieve every event won by each player.
    wins_query = """
        SELECT DISTINCT
            ep.participant_uuid AS uuid,
            ei.id AS event_id,
            ei.plain_display_name AS event

        FROM event_participants ep

        INNER JOIN event_info ei
            ON ei.id = ep.event_id

        WHERE ei.canonical = TRUE
          AND ei.ended_at IS NOT NULL
          AND ei.winner_team_id IS NOT NULL
          AND ep.team_id = ei.winner_team_id
    """

    win_rows = fetch_all(conn, wins_query)

    # Organize team history by player UUID.
    player_teams = {}

    for row in team_rows:
        uuid = row["uuid"]
        team_id = row["team_id"]

        player_teams.setdefault(uuid, set()).add(team_id)

    # Organize winning events by player UUID.
    player_wins = {}

    for row in win_rows:
        uuid = row["uuid"]

        player_wins.setdefault(uuid, []).append({
            "event_id": row["event_id"],
            "event": row["event"]
        })

    # Assemble final player profiles.
    result = []

    for player in players:
        uuid = player["uuid"]
        player_key = str(uuid)

        event_history = player_scores.get(player_key, [])
        event_count = len(event_history)

        # Average individual score across events played.
        average_score = None

        if event_count > 0:
            average_score = (
                player_score_totals[player_key] / event_count
            )

        result.append({
            "name": player["name"],
            "uuid": uuid,
            "won": int(player["won"] or 0),

            # Overall rank is the average of event ranks.
            "rank": calculate_overall_rank(
                player_event_ranks.get(player_key, [])
            ),

            "avg": average_score,
            "events": int(player["events"] or 0),
            "scores": event_history,

            "teams": sorted(
                player_teams.get(uuid, set())
            ),

            "wins": player_wins.get(uuid, [])
        })

    return result

# ============================================================
# PLAYER RANK CALCULATIONS
# ============================================================

def calculate_event_average(scores):
    """
    Calculates the average score for an event.

    Scores should contain the final individual scores
    for the players included in that event.
    """

    valid_scores = [
        score for score in scores
        if score is not None
    ]

    if not valid_scores:
        return None

    return sum(valid_scores) / len(valid_scores)


def calculate_player_event_rank(player_score, event_average):
    """
    Calculates a player's rank for one event.
    """

    if player_score is None or event_average is None:
        return None

    if event_average == 0:
        return None

    return player_score / event_average


def calculate_overall_rank(event_ranks):
    """
    Calculates overall rank by dividing the sum of valid
    event ranks by the total number of events played.
    """

    if not event_ranks:
        return None

    valid_ranks = [
        rank for rank in event_ranks
        if rank is not None
    ]

    return sum(valid_ranks) / len(event_ranks)

