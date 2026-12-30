
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import engine


def main():
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text(
                    """
                    SELECT
                        current_database(),
                        current_user,
                        version()
                    """
                )
            ).one()

            print("\n=== DATABASE CONNECTION SUCCESS ===")
            print(f"Database : {result[0]}")
            print(f"User     : {result[1]}")
            print(f"Version  : {result[2]}")

    except SQLAlchemyError as error:
        print("\n=== DATABASE CONNECTION FAILED ===")
        print(f"Error: {type(error).__name__}: {error}")
        raise SystemExit(1)

    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
