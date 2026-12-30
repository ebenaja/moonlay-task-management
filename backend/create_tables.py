
from app.db.session import Base, engine
from app.models import Task, User


def main():
    try:
        Base.metadata.create_all(bind=engine)

        print("=== DATABASE TABLE CREATION SUCCESS ===")
        print("Database : moonlay_task_management")
        print("Tables   : users, tasks")
        print("Models   : User, Task")
        print("Status   : Created or already exist")

    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
