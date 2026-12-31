
"use client";

import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ClipboardList,
  LoaderCircle,
  X,
} from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

import {
  createTask,
  updateTask,
} from "@/services/task.service";

import type { User } from "@/types/auth";
import type { Task, TaskPayload } from "@/types/task";

// ======================================================
// VALIDATION SCHEMA
// ======================================================

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title is required.")
    .max(150, "Title cannot exceed 150 characters."),

  description: z
    .string()
    .trim()
    .min(1, "Description is required."),

  status: z.enum(["todo", "in_progress", "done"]),

  deadline: z
    .string()
    .min(1, "Deadline is required."),

  assignee_id: z
    .string()
    .min(1, "Please select an assignee."),
});

type TaskFormValues = z.infer<typeof taskSchema>;

// ======================================================
// COMPONENT PROPS
// ======================================================

interface TaskFormModalProps {
  open: boolean;
  users: User[];
  task?: Task | null;
  onClose: () => void;
  onSaved: (task: Task) => void;
}

// ======================================================
// STYLES
// ======================================================

const inputClassName =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const labelClassName =
  "mb-2 block text-sm font-medium text-slate-700";

const errorClassName =
  "mt-1.5 text-xs text-red-600";

// ======================================================
// COMPONENT
// ======================================================

export default function TaskFormModal({
  open,
  users,
  task,
  onClose,
  onSaved,
}: TaskFormModalProps) {

  const dialogRef = useRef<HTMLElement>(null);

  const onCloseRef = useRef(onClose);

  const isSubmittingRef = useRef(false);

  // Keep latest callbacks available to keyboard handlers.
  onCloseRef.current = onClose;

  // ====================================================
  // REACT HOOK FORM
  // ====================================================

  const {
    register,
    handleSubmit,
    reset,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),

    defaultValues: {
      title: "",
      description: "",
      status: "todo",
      deadline: "",
      assignee_id: "",
    },
  });

  isSubmittingRef.current = isSubmitting;

  const isEditing = Boolean(task);

  // ====================================================
  // INITIALIZE FORM
  // ====================================================

  useEffect(() => {
    if (!open) return;

    reset({
      title: task?.title ?? "",

      description: task?.description ?? "",

      status: task?.status ?? "todo",

      deadline: task?.deadline
        ? task.deadline.slice(0, 10)
        : "",

      assignee_id: task
        ? String(task.assignee_id)
        : String(users[0]?.id ?? ""),
    });

  }, [open, task, users, reset]);

  // ====================================================
  // ACCESSIBILITY: FOCUS MANAGEMENT
  // ====================================================

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;

    if (!dialog) return;

    // Remember the previously focused element.
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Prevent background scrolling.
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    // Focus the first input.
    const initialFocus =
      dialog.querySelector<HTMLElement>(
        "[data-autofocus]"
      );

    (initialFocus ?? dialog).focus();

    // Keyboard navigation.
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!isSubmittingRef.current) {
          event.preventDefault();

          onCloseRef.current();
        }

        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = Array.from(
        dialog!.querySelectorAll<HTMLElement>(
          [
            "button:not([disabled])",
            "input:not([disabled])",
            "select:not([disabled])",
            "textarea:not([disabled])",
            "[href]",
            "[tabindex]:not([tabindex='-1'])",
          ].join(",")
        )
      ).filter(
        (element) => element.getClientRects().length > 0
      );

      if (focusableElements.length === 0) {
        event.preventDefault();

        dialog!.focus();

        return;
      }

      const firstElement = focusableElements[0];

      const lastElement =
        focusableElements[focusableElements.length - 1];

      const activeElement = document.activeElement;

      // Shift + Tab from first element.
      if (
        event.shiftKey &&
        (
          activeElement === firstElement ||
          !dialog!.contains(activeElement)
        )
      ) {
        event.preventDefault();

        lastElement.focus();

        return;
      }

      // Tab from last element.
      if (
        !event.shiftKey &&
        (
          activeElement === lastElement ||
          !dialog!.contains(activeElement)
        )
      ) {
        event.preventDefault();

        firstElement.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      // Restore previous scrolling behavior.
      document.body.style.overflow = previousOverflow;

      // Restore focus to the element that opened the modal.
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  // ====================================================
  // FORM SUBMISSION
  // ====================================================

  async function onSubmit(values: TaskFormValues) {
    const payload: TaskPayload = {
      title: values.title.trim(),

      description: values.description.trim(),

      status: values.status,

      deadline: values.deadline,

      assignee_id: Number(values.assignee_id),
    };

    try {
      const savedTask = task
        ? await updateTask(task.id, payload)
        : await createTask(payload);

      toast.success(
        task
          ? "Task updated successfully."
          : "Task created successfully.",
        {
          description: savedTask.title,
        }
      );

      onSaved(savedTask);

      reset();

      onClose();

    } catch (error) {
      let message = task
        ? "Unable to update task."
        : "Unable to create task.";

      if (axios.isAxiosError(error)) {
        const detail = error.response?.data?.detail;

        if (typeof detail === "string") {
          message = detail;

        } else if (Array.isArray(detail)) {
          message = "Please check the submitted task information.";

        } else if (!error.response) {
          message = "Server unavailable. Check your connection.";
        }
      }

      toast.error("Operation failed", {
        description: message,
      });
    }
  }

  // ====================================================
  // CLOSED STATE
  // ====================================================

  if (!open) return null;

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSubmitting
        ) {
          onClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        aria-describedby="task-modal-description"
        tabIndex={-1}
        className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl outline-none"
      >

        {/* ==========================================
            MODAL HEADER
        ========================================== */}

        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">

          <div className="flex gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ClipboardList size={19} />
            </div>

            <div>
              <h2
                id="task-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                {isEditing
                  ? "Edit Task"
                  : "Create New Task"}
              </h2>

              <p
                id="task-modal-description"
                className="mt-1 text-sm text-slate-500"
              >
                {isEditing
                  ? "Update the task information below."
                  : "Add a new task to your workspace."}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
          >
            <X size={19} />
          </button>

        </div>

        {/* ==========================================
            FORM
        ========================================== */}

        <form onSubmit={handleSubmit(onSubmit)}>

          <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-6">

            {/* Task Title */}
            <div>
              <label
                htmlFor="task-title"
                className={labelClassName}
              >
                Task Title{" "}
                <span className="text-red-500">*</span>
              </label>

              <input
                id="task-title"
                {...register("title")}
                data-autofocus
                placeholder="e.g. Design dashboard interface"
                maxLength={150}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={
                  errors.title
                    ? "task-title-error"
                    : undefined
                }
                className={inputClassName}
              />

              {errors.title && (
                <p
                  id="task-title-error"
                  role="alert"
                  className={errorClassName}
                >
                  {errors.title.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="task-description"
                className={labelClassName}
              >
                Description{" "}
                <span className="text-red-500">*</span>
              </label>

              <textarea
                id="task-description"
                {...register("description")}
                placeholder="Describe the task and its objectives..."
                rows={4}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description
                    ? "task-description-error"
                    : undefined
                }
                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
              />

              {errors.description && (
                <p
                  id="task-description-error"
                  role="alert"
                  className={errorClassName}
                >
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Status and Deadline */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div>
                <label
                  htmlFor="task-status"
                  className={labelClassName}
                >
                  Status
                </label>

                <select
                  id="task-status"
                  {...register("status")}
                  disabled={isSubmitting}
                  className={inputClassName}
                >
                  <option value="todo">To Do</option>

                  <option value="in_progress">
                    In Progress
                  </option>

                  <option value="done">
                    Completed
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="task-deadline"
                  className={labelClassName}
                >
                  Deadline{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="task-deadline"
                  type="date"
                  {...register("deadline")}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.deadline)}
                  aria-describedby={
                    errors.deadline
                      ? "task-deadline-error"
                      : undefined
                  }
                  className={inputClassName}
                />

                {errors.deadline && (
                  <p
                    id="task-deadline-error"
                    role="alert"
                    className={errorClassName}
                  >
                    {errors.deadline.message}
                  </p>
                )}
              </div>

            </div>

            {/* Assignee */}
            <div>
              <label
                htmlFor="task-assignee"
                className={labelClassName}
              >
                Assignee{" "}
                <span className="text-red-500">*</span>
              </label>

              <select
                id="task-assignee"
                {...register("assignee_id")}
                disabled={
                  isSubmitting || users.length === 0
                }
                aria-invalid={Boolean(errors.assignee_id)}
                aria-describedby={
                  errors.assignee_id
                    ? "task-assignee-error"
                    : "task-assignee-help"
                }
                className={inputClassName}
              >
                <option value="">
                  Select an assignee
                </option>

                {users.map((user) => (
                  <option
                    key={user.id}
                    value={user.id}
                  >
                    {user.full_name} ({user.email})
                  </option>
                ))}
              </select>

              {errors.assignee_id && (
                <p
                  id="task-assignee-error"
                  role="alert"
                  className={errorClassName}
                >
                  {errors.assignee_id.message}
                </p>
              )}

              {users.length === 0 && (
                <p className="mt-1.5 text-xs text-amber-600">
                  No registered users are available.
                </p>
              )}

              <p
                id="task-assignee-help"
                className="mt-1.5 text-xs text-slate-400"
              >
                Assignee data is retrieved from the user API.
              </p>
            </div>

          </div>

          {/* ========================================
              MODAL FOOTER
          ======================================== */}

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isSubmitting || users.length === 0
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />

                  Saving...
                </>
              ) : (
                isEditing
                  ? "Save Changes"
                  : "Create Task"
              )}
            </button>

          </div>

        </form>
      </section>
    </div>
  );
}
