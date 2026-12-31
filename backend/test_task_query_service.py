
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.services.task_query_service import (
    get_task_summary,
    get_tasks_by_status,
    get_uncompleted_tasks,
    get_tasks_due_today,
    search_tasks_by_title,
    get_task_assignee,
)


def main():
    db: Session = SessionLocal()

    try:
        print("\n===== TASK SUMMARY =====")
        print(get_task_summary(db))

        print("\n===== IN PROGRESS TASKS =====")
        print(get_tasks_by_status(db, "in_progress"))

        print("\n===== UNCOMPLETED TASKS =====")
        print(get_uncompleted_tasks(db))

        print("\n===== TASKS DUE TODAY =====")
        print(get_tasks_due_today(db))

        print("\n===== SEARCH TASKS =====")
        print(search_tasks_by_title(db, "dashboard"))

        print("\n===== TASK ASSIGNEE =====")
        print(get_task_assignee(db, "dashboard"))

    finally:
        db.close()


if __name__ == "__main__":
    main()
