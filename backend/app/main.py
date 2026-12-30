
from fastapi import FastAPI

app = FastAPI(
    title="Moonlay Task Management API",
    description="REST API for Moonlay Task Management System",
    version="1.0.0",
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
