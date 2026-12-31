from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.tasks import router as tasks_router
from app.api.chat import router as chat_router
from app.db.chat_tables import create_chat_tables


app = FastAPI(
    title="Moonlay Task Management API",
    description="REST API for Moonlay Task Management System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(tasks_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")


@app.on_event("startup")
def initialize_chat_storage() -> None:
    create_chat_tables()


@app.get("/", tags=["Health"])
def root():
    return {"message": "Moonlay Task Management API", "status": "running"}


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "moonlay-task-management-api"}
