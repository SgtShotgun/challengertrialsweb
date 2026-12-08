import database

conn = None

try:
    conn = database.get_connection()

    print("Database connected!")

    print("\nCURRENT EVENT:")
    print(database.fetch_current_event(conn))

    print("\nACTIVE TEAMS:")
    print(database.fetch_active_teams(conn))

    print("\nACTIVE PARTICIPANTS:")
    print(database.fetch_active_participants(conn))

    print("\nIN-GAME TEAMS:")
    print(database.fetch_in_game_teams(conn))

    print("\nIN-GAME PARTICIPANTS:")
    print(database.fetch_in_game_participants(conn))

    print("\nLIVE STANDINGS:")
    print(database.fetch_live_standings(conn))

except Exception as e:
    print("Database test failed:", e)

finally:
    if conn is not None:
        conn.close()