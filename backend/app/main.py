
from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.tasks import router as tasks_router


app = FastAPI(
    title="Moonlay Task Management API",
    description="REST API for Moonlay Task Management System",
    version="1.0.0",
)


# Register Authentication Router
app.include_router(
    auth_router,
    prefix="/api/v1",
)

# Register Tasks Router
app.include_router(
    tasks_router,
    prefix="/api/v1",
)

# Register Users Router
app.include_router(
    users_router,
    prefix="/api/v1",
)


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "Moonlay Task Management API",
        "status": "running",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "moonlay-task-management-api",
    }
