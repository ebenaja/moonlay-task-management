
from datetime import date, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)

from app.models.task import TaskStatus


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1)
    status: TaskStatus = TaskStatus.TODO
    deadline: date
    assignee_id: int = Field(gt=0)

    @field_validator("title", mode="before")
    @classmethod
    def validate_title(cls, value):
        if isinstance(value, str):
            value = value.strip()

        if not value:
            raise ValueError("Task title cannot be empty.")

        return value


class TaskUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1)
    status: TaskStatus
    deadline: date
    assignee_id: int = Field(gt=0)

    @field_validator("title", mode="before")
    @classmethod
    def validate_title(cls, value):
        if isinstance(value, str):
            value = value.strip()

        if not value:
            raise ValueError("Task title cannot be empty.")

        return value


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    status: TaskStatus
    deadline: date
    assignee_id: int
    created_at: datetime
    updated_at: datetime
