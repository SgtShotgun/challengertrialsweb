import database


def main():
    print("Connecting to database...\n")

    try:
        # Test database connection
        conn = database.get_connection()

        print("SUCCESS: Connected to MySQL!\n")

        # Test active teams
        print("========== ACTIVE TEAMS ==========")
        teams = database.fetch_active_teams(conn)

        for team in teams:
            print(team)

        # Test active participants
        print("\n====== ACTIVE PARTICIPANTS ======")
        participants = database.fetch_active_participants(conn)

        for participant in participants:
            print(participant)

        # Test in-game teams
        print("\n========== IN-GAME TEAMS ==========")
        game_teams = database.fetch_in_game_teams(conn)

        for team in game_teams:
            print(team)

        # Test in-game participants
        print("\n====== IN-GAME PARTICIPANTS ======")
        game_participants = database.fetch_in_game_participants(conn)

        for participant in game_participants:
            print(participant)

        # Test active version
        print("\n========== ACTIVE VERSION ==========")
        version = database.fetch_active_version(conn)

        print("Active Version:", version)

        print("\nSUCCESS: All database queries completed!")

        conn.close()

    except Exception as e:
        print("\nDATABASE TEST FAILED:")
        print(type(e).__name__, e)
        conn.close()


if __name__ == "__main__":
    main()