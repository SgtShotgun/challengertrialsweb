from flask import Flask, jsonify
from flask_cors import CORS
from decimal import Decimal

import database

app = Flask(__name__)

# Allow your frontend to communicate with the API.
# We can restrict this to your website's domain before production.
CORS(app)


def convert_number(value):
    """Convert MySQL Decimal values into JSON-compatible numbers."""
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    return value


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online"
    })

@app.route("/version")
def get_version():
    conn = database.get_connection()

    try:
        version = database.fetch_active_version(conn)

        return jsonify({
            "active_version": version
        })

    finally:
        conn.close()

@app.route("/event/current")
def get_current_event():
    conn = database.get_connection()

    try:
        event = database.fetch_current_event(conn)

        if event is None:
            return jsonify({
                "error": "No canonical event found"
            }), 404

        # Convert dates and timestamps for JSON.
        for key, value in event.items():
            if hasattr(value, "isoformat"):
                event[key] = value.isoformat()

        return jsonify(event)

    finally:
        conn.close()

@app.route("/events/previous")
def get_previous_events():
    conn = database.get_connection()

    try:
        current = database.fetch_current_event(conn)

        current_id = current["id"] if current else None

        events = database.fetch_previous_events(
            conn, current_id
        )

        for event in events:
            for key, value in event.items():
                if hasattr(value, "isoformat"):
                    event[key] = value.isoformat()

        return jsonify(events)

    finally:
        conn.close()

@app.route("/game/teams", methods=["GET"])
def get_teams():
    conn = database.get_connection()

    try:
        in_game_teams = database.fetch_in_game_teams(conn)

        return jsonify({
            "in_game_teams": in_game_teams
        })

    finally:
        conn.close()

@app.route("/game/participants", methods=["GET"])
def get_teams():
    conn = database.get_connection()

    try:
        in_game_teams = database.fetch_in_game_teams(conn)

        return jsonify({
            "in_game_teams": in_game_teams
        })

    finally:
        conn.close()

@app.route("/teams", methods=["GET"])
def get_teams():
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
                "total_score": convert_number(team["score"]),
                "players": participants_by_team.get(team_id, [])
            })

        return jsonify(result)

    except Exception as e:
        app.logger.exception("Failed to retrieve team standings")

        return jsonify({
            "error": str(e)
        }), 500

    finally:
        if conn is not None:
            conn.close()

@app.route("/participants", methods=["GET"])
def get_teams():
    conn = database.get_connection()

    try:
        active_participants = database.fetch_active_participants

        return jsonify({
            "active_participants": active_participants
        })

    finally:
        conn.close()

@app.route("/live", methods=["GET"])
def live():
    conn = None

    try:
        conn = database.get_connection()

        event = database.fetch_current_event(conn)

        if event is None or not event["canonical"]:
            return jsonify({
                "event": None,
                "message": "No canonical event"
            })

        # Retrieve active or in-game standings here.

        return jsonify({
            "event": event
        })

    except Exception:
        app.logger.exception("Failed to retrieve live event")
        return jsonify({"error": "Unable to retrieve live event"}), 500

    finally:
        if conn is not None:
            conn.close()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)