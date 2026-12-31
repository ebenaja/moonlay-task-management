
import { api } from "@/lib/api";

import type {
  Task,
  TaskPayload,
  TaskStatus,
} from "@/types/task";

// GET ALL TASKS
export async function getTasks(): Promise<Task[]> {
  const { data } = await api.get<Task[]>("/tasks/");

  return data;
}

// GET TASK BY ID
export async function getTaskById(
  id: number
): Promise<Task> {
  const { data } = await api.get<Task>(`/tasks/${id}`);

  return data;
}

// CREATE TASK
export async function createTask(
  payload: TaskPayload
): Promise<Task> {
  const { data } = await api.post<Task>(
    "/tasks/",
    payload
  );

  return data;
}

// UPDATE TASK - PUT
export async function updateTask(
  id: number,
  payload: TaskPayload
): Promise<Task> {
  const { data } = await api.put<Task>(
    `/tasks/${id}`,
    payload
  );

  return data;
}

// UPDATE TASK STATUS - PATCH
export async function updateTaskStatus(
  id: number,
  status: TaskStatus
): Promise<Task> {
  const { data } = await api.patch<Task>(
    `/tasks/${id}/status`,
    {
      status,
    }
  );

  return data;
}

// DELETE TASK
export async function deleteTask(
  id: number
): Promise<void> {
  await api.delete(`/tasks/${id}`);
}
