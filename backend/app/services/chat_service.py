
import json
import logging
import re
from collections.abc import Mapping
from typing import Any, Callable

from google import genai
from sqlalchemy.orm import Session
from time import perf_counter

from app.core.config import settings
from app.services.task_query_service import (
    get_task_summary,
    get_tasks_by_status,
    get_uncompleted_tasks,
    get_tasks_due_today,
    search_tasks_by_title,
    get_task_assignee,
)


logger = logging.getLogger(__name__)

MAX_TOOL_ROUNDS = 3


# =====================================================
# SYSTEM INSTRUCTION
# =====================================================

SYSTEM_INSTRUCTION = """
Kamu adalah Moonlay AI Assistant, chatbot untuk aplikasi
Moonlay Task Management.

Tugas utamamu adalah membantu pengguna memahami dan mencari
informasi mengenai task yang tersimpan dalam aplikasi.

ATURAN UTAMA:

1. Untuk pertanyaan yang memerlukan data task, gunakan hanya
   data yang diberikan melalui fungsi backend.

2. Gunakan hasil fungsi sebagai satu-satunya sumber informasi
   faktual mengenai task.

3. Jangan mengarang jumlah task, judul, status, deadline,
   maupun nama assignee.

4. Jika hasil pencarian kosong, jelaskan bahwa task tidak
   ditemukan.

5. Gunakan Bahasa Indonesia untuk menjawab pengguna.

6. Sajikan jumlah dan informasi task secara jelas dan ringkas.

7. Untuk pertanyaan yang ambigu, mintalah klarifikasi.

8. Jangan mengklaim telah membuat, mengubah, atau menghapus task.

9. Kamu hanya memiliki akses baca terhadap data task.

10. Jangan menampilkan SQL, API key, token, atau informasi
    internal sistem kepada pengguna.

11. Gunakan zona waktu Asia/Jakarta ketika menjelaskan tanggal
    dan deadline.

12. Jika informasi tidak tersedia dari fungsi yang diberikan,
    sampaikan keterbatasan tersebut secara jujur.
"""


# =====================================================
# GEMINI FUNCTION DEFINITIONS
# =====================================================

GEMINI_TOOLS = [

    {
        "type": "function",
        "name": "get_task_summary",
        "description": (
            "Mengambil ringkasan seluruh task, termasuk total task, "
            "jumlah berdasarkan status, task belum selesai, "
            "deadline hari ini, dan task overdue."
        ),
        "parameters": {
            "type": "object",
            "properties": {},
        },
    },

    {
        "type": "function",
        "name": "get_tasks_by_status",
        "description": (
            "Mengambil daftar task berdasarkan status tertentu."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "task_status": {
                    "type": "string",
                    "enum": [
                        "todo",
                        "in_progress",
                        "done",
                    ],
                    "description": "Status task yang dicari.",
                },
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 50,
                    "description": (
                        "Jumlah maksimum task yang dikembalikan."
                    ),
                },
            },
            "required": ["task_status"],
        },
    },

    {
        "type": "function",
        "name": "get_uncompleted_tasks",
        "description": (
            "Mengambil daftar task yang belum selesai, yaitu "
            "task dengan status todo atau in_progress."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 50,
                },
            },
        },
    },

    {
        "type": "function",
        "name": "get_tasks_due_today",
        "description": (
            "Mengambil task yang memiliki deadline hari ini "
            "berdasarkan tanggal Asia/Jakarta."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 50,
                },
            },
        },
    },

    {
        "type": "function",
        "name": "search_tasks_by_title",
        "description": (
            "Mencari task berdasarkan sebagian atau seluruh judul."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Kata kunci judul task.",
                },
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 50,
                },
            },
            "required": ["query"],
        },
    },

    {
        "type": "function",
        "name": "get_task_assignee",
        "description": (
            "Mencari nama assignee atau penanggung jawab "
            "berdasarkan judul task."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "title_query": {
                    "type": "string",
                    "description": "Judul atau kata kunci task.",
                },
            },
            "required": ["title_query"],
        },
    },
]


# =====================================================
# ALLOWED FUNCTION HANDLERS
# =====================================================

TOOL_HANDLERS: dict[
    str,
    Callable[..., Any],
] = {
    "get_task_summary": get_task_summary,
    "get_tasks_by_status": get_tasks_by_status,
    "get_uncompleted_tasks": get_uncompleted_tasks,
    "get_tasks_due_today": get_tasks_due_today,
    "search_tasks_by_title": search_tasks_by_title,
    "get_task_assignee": get_task_assignee,
}


# =====================================================
# TOOL EXECUTION
# =====================================================

def execute_tool(
    db: Session,
    tool_name: str,
    arguments: Any,
) -> dict:
    """
    Execute an approved read-only task query.

    No arbitrary SQL or database mutation is permitted.
    """

    handler = TOOL_HANDLERS.get(tool_name)

    if handler is None:
        return {
            "success": False,
            "error": "Requested function is not available.",
        }

    if not isinstance(arguments, Mapping):
        return {
            "success": False,
            "error": "Invalid function arguments.",
        }

    try:
        result = handler(
            db,
            **dict(arguments),
        )

        return {
            "success": True,
            "data": result,
        }

    except (TypeError, ValueError) as exc:
        logger.warning(
            "Invalid arguments for tool %s: %s",
            tool_name,
            exc,
        )

        return {
            "success": False,
            "error": str(exc),
        }

    except Exception:
        logger.exception(
            "Task query execution failed: %s",
            tool_name,
        )

        return {
            "success": False,
            "error": "Unable to retrieve task data.",
        }


# =====================================================
# GEMINI CLIENT
# =====================================================

class ChatServiceError(Exception):
    """Raised when the AI chat service cannot complete a request."""


def _normalize_message(message: str) -> str:
    """Normalize a message for conservative fast-path intent matching."""
    normalized = message.casefold()
    normalized = re.sub(r"[^a-z0-9\s]", " ", normalized)
    return re.sub(r"\s+", " ", normalized).strip()


def _contains_any(text: str, phrases: tuple[str, ...]) -> bool:
    return any(phrase in text for phrase in phrases)


def _format_task_list(tasks: list[dict], empty_message: str) -> str:
    if not tasks:
        return empty_message

    lines = [f"Saya menemukan **{len(tasks)} task**:"]
    status_labels = {
        "todo": "Belum dikerjakan",
        "in_progress": "Sedang dikerjakan",
        "done": "Selesai",
    }

    for index, task in enumerate(tasks, start=1):
        title = task.get("title") or "Tanpa judul"
        status = status_labels.get(
            str(task.get("status", "")).casefold(),
            str(task.get("status", "Tidak diketahui")),
        )
        deadline = task.get("deadline")
        assignee = task.get("assignee_name")

        details = [f"Status: {status}"]
        if deadline:
            details.append(f"Deadline: {deadline}")
        if assignee:
            details.append(f"Assignee: {assignee}")

        lines.append(f"{index}. **{title}** — " + "; ".join(details))

    return "\n".join(lines)


def _extract_assignee_title(message: str) -> str | None:
    """
    Extract the task title from common assignee questions.

    Examples:
    - Siapa assignee dari task Design Dashboard?
    - Siapa penanggung jawab tugas Design Dashboard?
    """
    normalized = _normalize_message(message)

    asks_assignee = _contains_any(
        normalized,
        (
            "siapa",
            "assignee",
            "penanggung jawab",
            "bertanggung jawab",
        ),
    )
    mentions_assignee = _contains_any(
        normalized,
        (
            "assignee",
            "penanggung jawab",
            "bertanggung jawab",
        ),
    )
    if not asks_assignee or not mentions_assignee:
        return None

    match = re.search(
        r"\b(?:task|tugas)\s+(.+?)\s*[?.!]*$",
        message.strip(),
        flags=re.IGNORECASE,
    )
    if not match:
        return None

    title_query = match.group(1).strip().strip("\"'“”‘’`")
    title_query = re.sub(r"[?.!]+$", "", title_query).strip()
    return title_query or None


def _format_assignee_result(result: Any, title_query: str) -> str:
    """Format the result of get_task_assignee without an extra LLM call."""
    if result is None or result == [] or result == {}:
        return f"Saya tidak menemukan task dengan judul **{title_query}**."

    if isinstance(result, Mapping):
        records = [dict(result)]
    elif isinstance(result, (list, tuple)):
        records = [
            dict(item) if isinstance(item, Mapping) else item
            for item in result
        ]
    else:
        records = [result]

    lines: list[str] = []

    status_labels = {
        "todo": "Belum dikerjakan",
        "in_progress": "Sedang dikerjakan",
        "done": "Selesai",
    }

    for record in records:
        if isinstance(record, Mapping):
            item = dict(record)
        else:
            item = {
                key: getattr(record, key, None)
                for key in (
                    "title",
                    "task_title",
                    "assignee_name",
                    "assignee",
                    "full_name",
                    "status",
                    "deadline",
                )
            }

        title = (
            item.get("title")
            or item.get("task_title")
            or title_query
        )

        assignee = (
            item.get("assignee_name")
            or item.get("full_name")
            or item.get("assignee")
            or item.get("user_name")
        )

        if isinstance(assignee, Mapping):
            assignee = (
                assignee.get("full_name")
                or assignee.get("name")
                or assignee.get("email")
            )
        elif assignee is not None and not isinstance(assignee, str):
            assignee = (
                getattr(assignee, "full_name", None)
                or getattr(assignee, "name", None)
            )

        if not assignee:
            lines.append(
                f"Task **{title}** ditemukan, tetapi informasi assignee tidak tersedia."
            )
            continue

        lines.append(
            f"Assignee dari task **{title}** adalah **{assignee}**."
        )

        status = item.get("status")
        if hasattr(status, "value"):
            status = status.value
        if status:
            status_text = status_labels.get(
                str(status).casefold(),
                str(status),
            )
            lines.append(f"- **Status:** {status_text}")

        deadline = item.get("deadline")
        if deadline:
            if hasattr(deadline, "strftime"):
                deadline = deadline.strftime("%d-%m-%Y")
            lines.append(f"- **Deadline:** {deadline}")

    return "\n".join(lines) if lines else (
        f"Saya tidak menemukan informasi assignee untuk task **{title_query}**."
    )


def _try_direct_response(db: Session, message: str) -> str | None:
    """Answer common, unambiguous task questions without calling Gemini."""
    text = _normalize_message(message)

    if not _contains_any(text, ("task", "tugas")):
        return None

    # Assignee questions are deterministic database lookups too.
    # Do not send these to Gemini: the task title is already present in the question.
    title_query = _extract_assignee_title(message)
    if title_query:
        started = perf_counter()
        result = get_task_assignee(db, title_query)
        logger.info(
            "[CHAT PERF] direct route=get_task_assignee db=%.3fs",
            perf_counter() - started,
        )
        return _format_assignee_result(result, title_query)

    asks_for_list = _contains_any(
        text,
        ("tampilkan", "daftar", "list", "sebutkan", "apa saja", "lihatkan"),
    )
    asks_for_count = _contains_any(
        text,
        ("berapa", "jumlah", "total", "banyak"),
    )

    mentions_uncompleted = _contains_any(
        text,
        ("belum selesai", "belum dikerjakan", "tidak selesai", "uncompleted"),
    )
    mentions_completed = _contains_any(
        text,
        ("sudah selesai", "telah selesai", "task selesai", "tugas selesai", "completed"),
    )
    mentions_today = _contains_any(
        text,
        ("hari ini", "today", "deadline hari ini", "jatuh tempo hari ini"),
    )
    mentions_overdue = _contains_any(
        text,
        ("overdue", "terlambat", "melewati deadline", "lewat deadline"),
    )

    # Common request: show incomplete tasks.
    if mentions_uncompleted and asks_for_list:
        started = perf_counter()
        tasks = get_uncompleted_tasks(db, limit=50)
        logger.info(
            "[CHAT PERF] direct route=get_uncompleted_tasks db=%.3fs",
            perf_counter() - started,
        )
        return _format_task_list(
            tasks,
            "Tidak ada task yang belum selesai saat ini.",
        )

    # Common request: show tasks due today.
    if mentions_today and asks_for_list:
        started = perf_counter()
        tasks = get_tasks_due_today(db, limit=50)
        logger.info(
            "[CHAT PERF] direct route=get_tasks_due_today db=%.3fs",
            perf_counter() - started,
        )
        return _format_task_list(
            tasks,
            "Tidak ada task dengan deadline hari ini.",
        )

    # Count and summary questions can be answered using one database query.
    asks_for_summary = (
        asks_for_count
        or _contains_any(text, ("ringkasan task", "statistik task", "progres task", "progress task"))
    )

    if asks_for_summary and (
        mentions_completed
        or mentions_uncompleted
        or mentions_today
        or mentions_overdue
        or _contains_any(text, ("status task", "ringkasan task", "statistik task", "total task", "jumlah task"))
    ):
        started = perf_counter()
        summary = get_task_summary(db)
        logger.info(
            "[CHAT PERF] direct route=get_task_summary db=%.3fs",
            perf_counter() - started,
        )

        total = int(summary.get("total_tasks", 0) or 0)
        completed = int(summary.get("completed", 0) or 0)
        uncompleted = int(summary.get("uncompleted", 0) or 0)
        todo = int(summary.get("todo", 0) or 0)
        in_progress = int(summary.get("in_progress", 0) or 0)
        due_today = int(summary.get("due_today", 0) or 0)
        overdue = int(summary.get("overdue", 0) or 0)

        if mentions_overdue and not (mentions_completed or mentions_uncompleted):
            return f"Saat ini terdapat **{overdue} task** yang telah melewati deadline."

        if mentions_today and not (mentions_completed or mentions_uncompleted):
            return f"Terdapat **{due_today} task** dengan deadline hari ini."

        if mentions_completed and mentions_uncompleted:
            return (
                "Berdasarkan data task saat ini:\n\n"
                f"- **Task yang sudah selesai:** {completed}\n"
                f"- **Task yang belum selesai:** {uncompleted} "
                f"({todo} berstatus *todo*, {in_progress} berstatus *in progress*)\n\n"
                f"Total keseluruhan: **{total} task**."
            )

        if mentions_completed:
            return f"Jumlah task yang sudah selesai saat ini adalah **{completed} task**."

        if mentions_uncompleted:
            return (
                f"Jumlah task yang belum selesai saat ini adalah **{uncompleted} task** "
                f"({todo} berstatus *todo* dan {in_progress} berstatus *in progress*)."
            )

        return (
            "Ringkasan task saat ini:\n\n"
            f"- Total task: **{total}**\n"
            f"- Selesai: **{completed}**\n"
            f"- Belum selesai: **{uncompleted}**\n"
            f"- Deadline hari ini: **{due_today}**\n"
            f"- Overdue: **{overdue}**"
        )

    # Common request: show tasks by status.
    if asks_for_list and mentions_completed and not mentions_uncompleted:
        started = perf_counter()
        tasks = get_tasks_by_status(db, "done", limit=10)
        logger.info(
            "[CHAT PERF] direct route=get_tasks_by_status status=done db=%.3fs",
            perf_counter() - started,
        )
        return _format_task_list(tasks, "Belum ada task yang berstatus selesai.")

    return None


def generate_chat_response(
    db: Session,
    message: str,
) -> str:
    """Generate responses via direct database queries or Gemini for open-ended questions."""
    total_started = perf_counter()

    normalized_message = message.strip()
    if not normalized_message:
        raise ChatServiceError("Message cannot be empty.")

    # Fast path: common task questions are answered directly from PostgreSQL.
    # This avoids both Gemini API calls required by a function-calling round trip.
    try:
        direct_answer = _try_direct_response(db, normalized_message)
        if direct_answer is not None:
            logger.info(
                "[CHAT PERF] route=direct total=%.3fs",
                perf_counter() - total_started,
            )
            return direct_answer
    except Exception:
        # Do not silently fabricate an answer; log and fall back to Gemini tools.
        logger.exception("Direct task response failed; falling back to Gemini.")

    # API credentials are only required for questions that need the LLM.
    api_key = (
        settings.gemini_api_key.get_secret_value()
        if settings.gemini_api_key
        else ""
    )
    if not api_key:
        raise ChatServiceError("Gemini API key is not configured.")
    if not settings.gemini_model:
        raise ChatServiceError("Gemini model is not configured.")

    try:
        with genai.Client(api_key=api_key) as client:
            # FIRST INTERACTION
            initial_started = perf_counter()
            interaction = client.interactions.create(
                model=settings.gemini_model,
                input=normalized_message,
                system_instruction=SYSTEM_INSTRUCTION,
                tools=GEMINI_TOOLS,
                generation_config={
                    "temperature": 0.2,
                    "max_output_tokens": 400,
                    "thinking_level": "low",
                },
            )
            logger.info(
                "[CHAT PERF] Gemini initial interaction=%.3fs",
                perf_counter() - initial_started,
            )

            # FUNCTION-CALLING LOOP
            for round_number in range(MAX_TOOL_ROUNDS):
                function_calls = [
                    step
                    for step in (interaction.steps or [])
                    if step.type == "function_call"
                ]

                if not function_calls:
                    answer = interaction.output_text
                    if answer and answer.strip():
                        logger.info(
                            "[CHAT PERF] route=gemini rounds=%d total=%.3fs",
                            round_number,
                            perf_counter() - total_started,
                        )
                        return answer.strip()

                    step_types = [
                        step.type for step in (interaction.steps or [])
                    ]
                    raise ChatServiceError(
                        "Gemini returned no text response. "
                        f"Status: {interaction.status}. Steps: {step_types}"
                    )

                function_results = []
                for step in function_calls:
                    logger.info("Gemini requested function: %s", step.name)
                    tool_started = perf_counter()
                    tool_result = execute_tool(
                        db=db,
                        tool_name=step.name,
                        arguments=step.arguments or {},
                    )
                    logger.info(
                        "[CHAT PERF] database tool=%s duration=%.3fs",
                        step.name,
                        perf_counter() - tool_started,
                    )

                    function_results.append({
                        "type": "function_result",
                        "name": step.name,
                        "call_id": step.id,
                        "result": [{
                            "type": "text",
                            "text": json.dumps(
                                tool_result,
                                ensure_ascii=False,
                                default=str,
                            ),
                        }],
                    })

                # Send database results back to Gemini for natural-language wording.
                final_started = perf_counter()
                interaction = client.interactions.create(
                    model=settings.gemini_model,
                    previous_interaction_id=interaction.id,
                    tools=GEMINI_TOOLS,
                    input=function_results,
                    generation_config={
                        "temperature": 0.2,
                        "max_output_tokens": 400,
                        "thinking_level": "low",
                    },
                )
                logger.info(
                    "[CHAT PERF] Gemini function-result interaction=%.3fs",
                    perf_counter() - final_started,
                )

            raise ChatServiceError(
                "Gemini exceeded the maximum function calling rounds."
            )

    except ChatServiceError:
        raise
    except Exception as exc:
        logger.exception("Gemini interaction failed.")
        raise ChatServiceError(
            "Unable to communicate with the AI service."
        ) from exc
    finally:
        logger.info(
            "[CHAT PERF] request finished total=%.3fs",
            perf_counter() - total_started,
        )
