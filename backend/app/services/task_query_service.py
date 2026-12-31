from datetime import date, datetime
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.task import Task, TaskStatus
from app.models.user import User


JAKARTA_TIMEZONE = ZoneInfo("Asia/Jakarta")
DEFAULT_LIMIT = 10
MAX_LIMIT = 50

# Trusted request context key. The value is set by the authenticated chat API
# from current_user.id; it is never read from the user's message or tool args.
TASK_OWNER_CONTEXT_KEY = "task_owner_id"


def get_today_jakarta() -> date:
    return datetime.now(JAKARTA_TIMEZONE).date()


def normalize_limit(limit: int) -> int:
    return max(1, min(limit, MAX_LIMIT))


def resolve_task_owner_id(
    db: Session,
    owner_id: int | None = None,
) -> int:
    """Resolve trusted owner scope; fail closed when no owner is supplied."""
    resolved = owner_id
    if resolved is None:
        resolved = db.info.get(TASK_OWNER_CONTEXT_KEY)

    if isinstance(resolved, bool) or not isinstance(resolved, int) or resolved <= 0:
        raise RuntimeError(
            "Task owner context is required. Set it from the authenticated user."
        )

    return resolved


def get_task_query(owner_id: int):
    """Build a task query scoped to one owner, including assignee display data."""
    return (
        select(
            Task.id.label("id"),
            Task.title.label("title"),
            Task.description.label("description"),
            Task.status.label("status"),
            Task.deadline.label("deadline"),
            Task.assignee_id.label("assignee_id"),
            User.full_name.label("assignee_name"),
            Task.created_at.label("created_at"),
            Task.updated_at.label("updated_at"),
        )
        .join(User, Task.assignee_id == User.id)
        .where(Task.owner_id == owner_id)
    )


def serialize_task_row(row) -> dict:
    status = row.status
    if isinstance(status, TaskStatus):
        status = status.value

    return {
        "id": row.id,
        "title": row.title,
        "description": row.description,
        "status": status,
        "deadline": row.deadline.isoformat() if row.deadline else None,
        "assignee_id": row.assignee_id,
        "assignee_name": row.assignee_name,
        "created_at": row.created_at.isoformat() if row.created_at else None,
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


def execute_task_query(db: Session, statement) -> list[dict]:
    return [serialize_task_row(row) for row in db.execute(statement).all()]


def get_task_summary(
    db: Session,
    owner_id: int | None = None,
) -> dict:
    owner_id = resolve_task_owner_id(db, owner_id)
    today = get_today_jakarta()

    status_rows = db.execute(
        select(Task.status, func.count(Task.id))
        .where(Task.owner_id == owner_id)
        .group_by(Task.status)
    ).all()

    status_counts = {
        TaskStatus.TODO.value: 0,
        TaskStatus.IN_PROGRESS.value: 0,
        TaskStatus.DONE.value: 0,
    }

    for task_status, count in status_rows:
        key = task_status.value if isinstance(task_status, TaskStatus) else str(task_status)
        status_counts[key] = count

    total = sum(status_counts.values())

    due_today = db.scalar(
        select(func.count(Task.id)).where(
            Task.owner_id == owner_id,
            Task.deadline == today,
        )
    ) or 0

    overdue = db.scalar(
        select(func.count(Task.id)).where(
            Task.owner_id == owner_id,
            Task.deadline < today,
            Task.status != TaskStatus.DONE,
        )
    ) or 0

    return {
        "date": today.isoformat(),
        "total_tasks": total,
        "todo": status_counts[TaskStatus.TODO.value],
        "in_progress": status_counts[TaskStatus.IN_PROGRESS.value],
        "completed": status_counts[TaskStatus.DONE.value],
        "uncompleted": (
            status_counts[TaskStatus.TODO.value]
            + status_counts[TaskStatus.IN_PROGRESS.value]
        ),
        "due_today": due_today,
        "overdue": overdue,
    }


def get_tasks_by_status(
    db: Session,
    task_status: str,
    limit: int = DEFAULT_LIMIT,
    owner_id: int | None = None,
) -> list[dict]:
    owner_id = resolve_task_owner_id(db, owner_id)
    try:
        validated_status = TaskStatus(task_status)
    except ValueError as exc:
        raise ValueError(
            "Invalid task status. Use todo, in_progress, or done."
        ) from exc

    statement = (
        get_task_query(owner_id)
        .where(Task.status == validated_status)
        .order_by(Task.deadline.asc(), Task.id.asc())
        .limit(normalize_limit(limit))
    )
    return execute_task_query(db, statement)


def get_uncompleted_tasks(
    db: Session,
    limit: int = DEFAULT_LIMIT,
    owner_id: int | None = None,
) -> list[dict]:
    owner_id = resolve_task_owner_id(db, owner_id)
    statement = (
        get_task_query(owner_id)
        .where(Task.status != TaskStatus.DONE)
        .order_by(Task.deadline.asc(), Task.id.asc())
        .limit(normalize_limit(limit))
    )
    return execute_task_query(db, statement)


def get_tasks_due_today(
    db: Session,
    limit: int = DEFAULT_LIMIT,
    owner_id: int | None = None,
) -> list[dict]:
    owner_id = resolve_task_owner_id(db, owner_id)
    today = get_today_jakarta()
    statement = (
        get_task_query(owner_id)
        .where(Task.deadline == today)
        .order_by(Task.status.asc(), Task.id.asc())
        .limit(normalize_limit(limit))
    )
    return execute_task_query(db, statement)


def search_tasks_by_title(
    db: Session,
    query: str,
    limit: int = DEFAULT_LIMIT,
    owner_id: int | None = None,
) -> list[dict]:
    owner_id = resolve_task_owner_id(db, owner_id)
    normalized_query = query.strip()
    if not normalized_query:
        return []

    statement = (
        get_task_query(owner_id)
        .where(Task.title.ilike(f"%{normalized_query}%"))
        .order_by(Task.created_at.desc(), Task.id.desc())
        .limit(normalize_limit(limit))
    )
    return execute_task_query(db, statement)


def get_task_assignee(
    db: Session,
    title_query: str,
    owner_id: int | None = None,
) -> list[dict]:
    owner_id = resolve_task_owner_id(db, owner_id)
    normalized_query = title_query.strip()
    if not normalized_query:
        return []

    statement = (
        get_task_query(owner_id)
        .where(Task.title.ilike(f"%{normalized_query}%"))
        .order_by(Task.title.asc(), Task.id.asc())
        .limit(DEFAULT_LIMIT)
    )

    results = execute_task_query(db, statement)
    return [
        {
            "task_id": task["id"],
            "task_title": task["title"],
            "status": task["status"],
            "deadline": task["deadline"],
            "assignee_id": task["assignee_id"],
            "assignee_name": task["assignee_name"],
        }
        for task in results
    ]
