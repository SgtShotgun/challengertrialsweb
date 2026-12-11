from flask import Flask, jsonify
from flask_cors import CORS
from decimal import Decimal, ROUND_FLOOR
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

        system_state = database.fetch_event_settings(conn)

        event["system_state"] = system_state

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
# HISTORICAL EVENT SCORING
# ============================================================

@app.route("/events/<string:event_id>/scores", methods=["GET"])
def get_event_scores(event_id):
    conn = None

    try:
        conn = database.get_connection()

        # Confirm that the requested event exists.
        event = database.fetch_one(
            conn,
            """
            SELECT id
            FROM event_info
            WHERE id = %s
            LIMIT 1
            """,
            (event_id,)
        )

        if event is None:
            return jsonify({
                "error": "Event not found"
            }), 404

        # Retrieve event information.
        sessions = database.fetch_event_game_sessions(
            conn, event_id
        )

        score_events = database.fetch_event_score_events(
            conn, event_id
        )

        teams = database.fetch_event_teams(
            conn, event_id
        )

        participants = database.fetch_event_participants(
            conn, event_id
        )

        # ----------------------------------------------------
        # LOOKUP TABLES
        # ----------------------------------------------------

        team_lookup = {
            team["team_id"]: team
            for team in teams
        }

        participant_team_lookup = {
            str(player["participant_uuid"]): player["team_id"]
            for player in participants
            if player["participant_uuid"] is not None
        }

        def new_team_score(team_id):
            team = team_lookup.get(team_id, {})

            return {
                "team_id": team_id,
                "display_name": team.get("display_name", team_id),
                "color": team.get("color"),
                "score": Decimal("0")
            }

        def ensure_team_score(score_dict, team_id):
            if team_id not in score_dict:
                score_dict[team_id] = new_team_score(team_id)

            return score_dict[team_id]

        def new_player_score(uuid, ign, team_id):
            return {
                "participant_uuid": str(uuid),
                "ign": ign or "Unknown player",
                "team_id": team_id,
                "score": Decimal("0")
            }

        def make_score_record(row):
            return {
                "id": row["id"],
                "source_type": row["source_type"],
                "session_id": row["session_id"],
                "participant_uuid": row["participant_uuid"],
                "ign": row["ign"],
                "team_id": row["team_id"],
                "points_base": row["points_base"],
                "reason": row["reason"],
                "created_at": row["created_at"]
            }

        # ----------------------------------------------------
        # INITIALIZE EVENT TOTALS
        # ----------------------------------------------------

        event_team_totals = {
            team["team_id"]: new_team_score(team["team_id"])
            for team in teams
        }

        event_player_totals = {}

        # ----------------------------------------------------
        # INITIALIZE INDIVIDUAL GAME RESULTS
        # ----------------------------------------------------

        game_results = {}

        for session in sessions:
            session_id = session["id"]

            game_team_totals = {
                team["team_id"]: new_team_score(team["team_id"])
                for team in teams
            }

            game_results[session_id] = {
                "session_id": session_id,
                "game_type": session["game_type"],
                "start_time": session["start_time"],
                "multiplier": session["multiplier"],
                "teams": game_team_totals,
                "players": {},
                "score_events": []
            }

        # Manual adjustments have no individual game.
        event_adjustments = []

        # ----------------------------------------------------
        # PROCESS SCORE EVENTS
        # ----------------------------------------------------

        for row in score_events:
            session_id = row["session_id"]
            team_id = row["team_id"]

            points = Decimal(str(row["points_base"]))

            # Game-session scores use their stored multiplier
            # for cumulative team totals.
            #
            # Staff adjustments have no session and use 1.0.
            if session_id is None:
                multiplier = Decimal("1.0")
            else:
                multiplier = Decimal(str(row["multiplier"]))

            # -----------------------------------------------
            # EVENT-WIDE TEAM TOTAL
            # -----------------------------------------------

            event_team = ensure_team_score(
                event_team_totals,
                team_id
            )

            # Apply the multiplier and round this individual score down.
            multiplied_points = (points * multiplier).to_integral_value(
                rounding=ROUND_FLOOR
            )

            event_team["score"] += multiplied_points

            # -----------------------------------------------
            # EVENT-WIDE PLAYER TOTAL
            # -----------------------------------------------

            uuid = row["participant_uuid"]

            # NULL UUID records count toward teams,
            # but never toward individual player totals.
            if uuid is not None:
                player_key = str(uuid)

                if player_key not in event_player_totals:
                    player_team = participant_team_lookup.get(
                        player_key,
                        team_id
                    )

                    event_player_totals[player_key] = (
                        new_player_score(
                            uuid,
                            row["ign"],
                            player_team
                        )
                    )

                event_player_totals[player_key]["score"] += points

            # -----------------------------------------------
            # STAFF ADJUSTMENTS
            # -----------------------------------------------

            if session_id is None:
                event_adjustments.append(
                    make_score_record(row)
                )

                continue

            # -----------------------------------------------
            # INDIVIDUAL GAME TOTALS
            # -----------------------------------------------

            game = game_results.get(session_id)

            if game is None:
                continue

            # Game team scores use the multiplier,
            # with each score event rounded down.
            game_team = ensure_team_score(
                game["teams"],
                team_id
            )

            game_team["score"] += multiplied_points

            # Player scores are also unmultiplied.
            if uuid is not None:
                player_key = str(uuid)

                if player_key not in game["players"]:
                    player_team = participant_team_lookup.get(
                        player_key,
                        team_id
                    )

                    game["players"][player_key] = (
                        new_player_score(
                            uuid,
                            row["ign"],
                            player_team
                        )
                    )

                game["players"][player_key]["score"] += points

            game["score_events"].append(
                make_score_record(row)
            )

        # ----------------------------------------------------
        # FORMAT RESULTS
        # ----------------------------------------------------

        def sort_scores(scores):
            return sorted(
                scores.values(),
                key=lambda item: item["score"],
                reverse=True
            )

        formatted_games = []

        for game in game_results.values():
            formatted_games.append({
                "session_id": game["session_id"],
                "game_type": game["game_type"],
                "start_time": game["start_time"],
                "multiplier": game["multiplier"],

                # Both are unmultiplied.
                "teams": sort_scores(game["teams"]),
                "players": sort_scores(game["players"]),

                "score_events": game["score_events"]
            })

        result = {
            "event_id": event_id,

            # Team totals have multipliers applied.
            "teams": sort_scores(event_team_totals),

            # Player totals are never multiplied.
            "players": sort_scores(event_player_totals),

            "games": formatted_games,

            # These have no game session and use multiplier 1.0.
            "adjustments": event_adjustments
        }

        return jsonify(make_json_safe(result))

    except Exception:
        app.logger.exception(
            "Failed to retrieve historical event scores"
        )

        return jsonify({
            "error": "Unable to retrieve historical event scores"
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
