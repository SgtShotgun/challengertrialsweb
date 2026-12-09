from flask import Flask, jsonify
from flask_cors import CORS
from decimal import Decimal
from datetime import date, datetime
from uuid import UUID

import database

# ============================================================
# FLASK CONFIGURATION
# ============================================================

app = Flask(__name__)

# Allows your frontend to communicate with the API.
# Restrict this to your website's domain before production.
CORS(app)

# ============================================================
# JSON CONVERSION
# ============================================================

def convert_number(value):
    """Convert MySQL Decimal values into JSON-compatible numbers."""

    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)

    return value


def make_json_safe(data):
    """
    Recursively converts database values into JSON-compatible values.

    Handles:
        Decimal
        datetime
        date
        UUID
        Dictionaries
        Lists
    """

    if isinstance(data, Decimal):
        return convert_number(data)

    if isinstance(data, (datetime, date)):
        return data.isoformat()

    if isinstance(data, UUID):
        return str(data)

    if isinstance(data, dict):
        return {
            key: make_json_safe(value)
            for key, value in data.items()
        }

    if isinstance(data, (list, tuple)):
        return [
            make_json_safe(value)
            for value in data
        ]

    return data

# ============================================================
# HEALTH CHECK
# ============================================================

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online"
    })

# ============================================================
# EVENT INFORMATION
# ============================================================

@app.route("/event/current", methods=["GET"])
def get_current_event():
    conn = None

    try:
        conn = database.get_connection()

        event = database.fetch_current_event(conn)

        if event is None:
            return jsonify({
                "error": "No canonical event found"
            }), 404

        event["games"] = database.fetch_event_game_sessions(
            conn,
            event["id"]
        )

        event["teams"] = database.fetch_event_team_standings(
            conn,
            event["id"]
        )

        event["participants"] = database.fetch_event_participants(
            conn,
            event["id"]
        )

        return jsonify(make_json_safe(event))

    except Exception:
        app.logger.exception("Failed to retrieve current event")

        return jsonify({
            "error": "Unable to retrieve current event"
        }), 500

    finally:
        if conn is not None:
            conn.close()


@app.route("/events/previous", methods=["GET"])
def get_previous_events():
    conn = None

    try:
        conn = database.get_connection()

        current = database.fetch_current_event(conn)

        current_id = current["id"] if current else None

        events = database.fetch_previous_events(
            conn,
            current_id
        )
        for event in events:
            event["games"] = database.fetch_event_game_sessions(
                conn,
                event["id"]
            )

            event["teams"] = database.fetch_event_team_standings(
                conn,
                event["id"]
            )

            event["participants"] = database.fetch_event_participants(
                conn,
                event["id"]
            )
        for event in events:
            event["games"] = database.fetch_event_game_sessions(
                conn,
                event["id"]
            )

        return jsonify(make_json_safe(events))

    except Exception:
        app.logger.exception("Failed to retrieve previous events")

        return jsonify({
            "error": "Unable to retrieve previous events"
        }), 500

    finally:
        if conn is not None:
            conn.close()

# ============================================================
# ACTIVE STANDINGS
# ============================================================

@app.route("/teams", methods=["GET"])
def get_active_teams():
    conn = None

    try:
        conn = database.get_connection()

        teams = database.fetch_active_teams(conn)
        participants = database.fetch_active_participants(conn)

        participants_by_team = {}

        for participant in participants:
            team_id = participant["team_id"]

            if team_id not in participants_by_team:
                participants_by_team[team_id] = []

            participants_by_team[team_id].append({
                "name": participant["ign"],
                "score": convert_number(participant["score"]),
                "uuid": str(participant["participant_uuid"])
            })

        result = []

        for team in teams:
            team_id = team["team_id"]

            result.append({
                "team_id": team_id,
                "display_name": team["display_name"],
                "color": team["color"],
                "total_score": convert_number(team["score"]),
                "players": participants_by_team.get(team_id, [])
            })

        return jsonify(result)

    except Exception:
        app.logger.exception("Failed to retrieve active team standings")

        return jsonify({
            "error": "Unable to retrieve active team standings"
        }), 500

    finally:
        if conn is not None:
            conn.close()


@app.route("/participants", methods=["GET"])
def get_active_participants():
    conn = None

    try:
        conn = database.get_connection()

        participants = database.fetch_active_participants(conn)

        return jsonify(make_json_safe(participants))

    except Exception:
        app.logger.exception("Failed to retrieve active participants")

        return jsonify({
            "error": "Unable to retrieve active participants"
        }), 500

    finally:
        if conn is not None:
            conn.close()

# ============================================================
# IN-GAME STANDINGS
# ============================================================

@app.route("/game/teams", methods=["GET"])
def get_in_game_teams():
    conn = None

    try:
        conn = database.get_connection()

        teams = database.fetch_in_game_teams(conn)

        return jsonify(make_json_safe(teams))

    except Exception:
        app.logger.exception("Failed to retrieve in-game teams")

        return jsonify({
            "error": "Unable to retrieve in-game teams"
        }), 500

    finally:
        if conn is not None:
            conn.close()


@app.route("/game/participants", methods=["GET"])
def get_in_game_participants():
    conn = None

    try:
        conn = database.get_connection()

        participants = database.fetch_in_game_participants(conn)

        return jsonify(make_json_safe(participants))

    except Exception:
        app.logger.exception("Failed to retrieve in-game participants")

        return jsonify({
            "error": "Unable to retrieve in-game participants"
        }), 500

    finally:
        if conn is not None:
            conn.close()

# ============================================================
# LIVE TAB
# ============================================================

@app.route("/live", methods=["GET"])
def live():
    conn = None

    try:
        conn = database.get_connection()

        standings = database.fetch_live_standings(conn)

        return jsonify(make_json_safe(standings))

    except Exception:
        app.logger.exception("Failed to retrieve live standings")

        return jsonify({
            "error": "Unable to retrieve live standings"
        }), 500

    finally:
        if conn is not None:
            conn.close()

# ============================================================
# PLAYER STATISTICS
# ============================================================

@app.route("/players", methods=["GET"])
def get_player_statistics():
    conn = None

    try:
        conn = database.get_connection()

        players = database.fetch_player_statistics(conn)

        return jsonify(make_json_safe(players))

    except Exception:
        app.logger.exception("Failed to retrieve player statistics")

        return jsonify({
            "error": "Unable to retrieve player statistics"
        }), 500

    finally:
        if conn is not None:
            conn.close()

# ============================================================
# APPLICATION STARTUP
# ============================================================

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
