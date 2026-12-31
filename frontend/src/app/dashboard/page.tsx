
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  Clock3,
  Menu,
  ListTodo,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import { getApiErrorMessage, notify } from "@/lib/notifications";

import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import StatCard from "@/components/dashboard/stat-card";
import TaskFormModal from "@/components/tasks/task-form-modal";
import TaskAnalytics from "@/components/dashboard/task-analytics";
import DeleteTaskDialog from "@/components/tasks/delete-task-dialog";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";

import { getCurrentUser, logout } from "@/services/auth.service";

import {
  deleteTask,
  getTasks,
  updateTaskStatus,
} from "@/services/task.service";

import { getUsers } from "@/services/user.service";

import type { User } from "@/types/auth";

import type {
  Task,
  TaskStatus,
  TaskStatusFilter,
} from "@/types/task";

// ======================================================
// STATUS CONFIGURATION
// ======================================================

const statusConfig: Record<
  TaskStatus,
  {
    label: string;
    className: string;
  }
> = {
  todo: {
    label: "To Do",
    className: "bg-slate-100 text-slate-600",
  },

  in_progress: {
    label: "In Progress",
    className: "bg-blue-50 text-blue-700",
  },

  done: {
    label: "Completed",
    className: "bg-green-50 text-green-700",
  },
};

// ======================================================
// HELPER FUNCTIONS
// ======================================================

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// ======================================================
// DASHBOARD COMPONENT
// ======================================================

export default function DashboardPage() {
  const router = useRouter();

  // ----------------------------------------------------
  // USER AND TASK DATA
  // ----------------------------------------------------

  const [user, setUser] = useState<User | null>(null);

  const [tasks, setTasks] = useState<Task[]>([]);

  const [users, setUsers] = useState<User[]>([]);

  // ----------------------------------------------------
  // APPLICATION STATES
  // ----------------------------------------------------

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [mobileSidebarOpen, setMobileSidebarOpen] =
    useState(false);

  // ----------------------------------------------------
  // SEARCH AND FILTER
  // ----------------------------------------------------

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<TaskStatusFilter>("all");

  // ----------------------------------------------------
  // CREATE AND EDIT MODAL
  // ----------------------------------------------------

  const [isTaskModalOpen, setIsTaskModalOpen] =
    useState(false);

  const [editingTask, setEditingTask] =
    useState<Task | null>(null);

  // ----------------------------------------------------
  // DELETE CONFIRMATION
  // ----------------------------------------------------

  const [taskToDelete, setTaskToDelete] =
    useState<Task | null>(null);

  const [isDeleting, setIsDeleting] =
    useState(false);

  // ----------------------------------------------------
  // UPDATE STATUS
  // ----------------------------------------------------

  const [updatingTaskId, setUpdatingTaskId] =
    useState<number | null>(null);

  // ====================================================
  // LOAD DASHBOARD DATA
  // ====================================================

  const loadDashboard = useCallback(async () => {
    if (!sessionStorage.getItem("moonlay_access_token")) {
      logout();

      router.replace("/login");

      setLoading(false);
      setRefreshing(false);

      return;
    }

    try {
      const currentUser = await getCurrentUser();

      setUser(currentUser);

      const [taskData, userData] = await Promise.all([
        getTasks(),
        getUsers(),
      ]);

      setTasks(taskData);

      setUsers(userData);
      setError("");
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 401
      ) {
        logout();

        router.replace("/login");

        return;
      }

      let message =
        "Something went wrong while loading the workspace. Please try again.";

      if (axios.isAxiosError(err)) {
        const status = err.response?.status;

        if (!err.response) {
          message =
            "The server could not be reached. Check your connection and make sure the backend is running.";
        } else if (status === 403) {
          message =
            "You do not have permission to access this workspace.";
        } else if (status === 404) {
          message =
            "A required workspace resource could not be found. Please verify the backend API is available.";
        } else if (status && status >= 500) {
          message =
            "The server encountered an error while loading your workspace. Please try again shortly.";
        }
      }

      setError(message);
    } finally {
      setLoading(false);

      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // ====================================================
  // TASK STATISTICS
  // ====================================================

  const statistics = useMemo(() => {
    return {
      total: tasks.length,

      todo: tasks.filter(
        (task) => task.status === "todo"
      ).length,

      inProgress: tasks.filter(
        (task) => task.status === "in_progress"
      ).length,

      completed: tasks.filter(
        (task) => task.status === "done"
      ).length,
    };
  }, [tasks]);

  // ====================================================
  // SEARCH AND FILTER TASKS
  // ====================================================

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const assignee = users.find(
        (item) => item.id === task.assignee_id
      );

      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        (assignee?.full_name ?? "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        task.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, users, search, statusFilter]);

  // ====================================================
  // CREATE TASK
  // ====================================================

  function handleCreateTask() {
    setEditingTask(null);

    setIsTaskModalOpen(true);
  }

  // ====================================================
  // EDIT TASK
  // ====================================================

  function handleEditTask(task: Task) {
    setEditingTask(task);

    setIsTaskModalOpen(true);
  }

  // ====================================================
  // CLOSE TASK MODAL
  // ====================================================

  function handleCloseTaskModal() {
    setIsTaskModalOpen(false);

    setEditingTask(null);
  }

  // ====================================================
  // CREATE / UPDATE TASK SUCCESS
  // ====================================================

  function handleTaskSaved(savedTask: Task) {
    setTasks((currentTasks) => {
      const exists = currentTasks.some(
        (task) => task.id === savedTask.id
      );

      if (exists) {
        return currentTasks.map((task) =>
          task.id === savedTask.id
            ? savedTask
            : task
        );
      }

      return [savedTask, ...currentTasks];
    });

    setEditingTask(null);

    setIsTaskModalOpen(false);
  }

  // ====================================================
  // UPDATE TASK STATUS - PATCH
  // ====================================================

  async function handleStatusChange(
    task: Task,
    nextStatus: TaskStatus
  ) {
    if (
      task.status === nextStatus ||
      updatingTaskId !== null
    ) {
      return;
    }

    setUpdatingTaskId(task.id);

    try {
      const updatedTask = await updateTaskStatus(
        task.id,
        nextStatus
      );

      // Update task in local state
      setTasks((currentTasks) =>
        currentTasks.map((item) =>
          item.id === updatedTask.id
            ? updatedTask
            : item
        )
      );

      notify.success(
        "Task status updated successfully.",
        `${task.title} — ${statusConfig[nextStatus].label}`
      );
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 401
      ) {
        logout();
        router.replace("/login");
        return;
      }

      const message = getApiErrorMessage(
        err,
        "Unable to update task status."
      );

      notify.error("Status update failed.", message);
    } finally {
      setUpdatingTaskId(null);
    }
  }

  // ====================================================
  // DELETE TASK
  // ====================================================

  async function handleDeleteTask() {
    if (!taskToDelete || isDeleting) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteTask(taskToDelete.id);

      // Remove deleted task from dashboard
      setTasks((currentTasks) =>
        currentTasks.filter(
          (task) => task.id !== taskToDelete.id
        )
      );

      notify.success("Task deleted successfully.", taskToDelete.title);

      setTaskToDelete(null);
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 401
      ) {
        logout();
        router.replace("/login");
        return;
      }

      const message = getApiErrorMessage(
        err,
        "Unable to delete task. Please try again."
      );

      notify.error("Delete failed.", message);
    } finally {
      setIsDeleting(false);
    }
  }

  // ====================================================
  // LOGOUT
  // ====================================================

  function handleLogout() {
    logout();

    notify.success("You have signed out.");

    router.replace("/login");
  }

  // ====================================================
  // REFRESH DASHBOARD
  // ====================================================

  async function handleRefresh() {
    setRefreshing(true);

    await loadDashboard();
  }

  const firstName =
    user?.full_name.split(" ")[0] ?? "there";

  // ====================================================
  // LOADING STATE
  // ====================================================

  if (loading) {
    return <DashboardSkeleton />;
  }

  // ====================================================
  // ERROR STATE
  // ====================================================

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
        <section
          role="alert"
          aria-live="polite"
          className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertCircle size={26} />
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-red-600">
            Workspace connection
          </p>

          <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
            We couldn&apos;t load your workspace
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
            {error}
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Reconnecting..." : "Try again"}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-4 focus:ring-slate-500/10"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>

          <p className="mt-6 text-xs leading-5 text-slate-400">
            Your existing tasks have not been changed. You can retry the connection safely.
          </p>
        </section>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  // ====================================================
  // DASHBOARD UI
  // ====================================================

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Sidebar */}
      <DashboardSidebar
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content */}
      <main className="min-w-0 flex-1">

        {/* Header */}
        <header className="flex min-h-[76px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileSidebarOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-100 lg:hidden"
            >
              <Menu size={19} />
            </button>

            <div>
              <p className="text-xs text-slate-400">
                Workspace / Overview
              </p>

              <h1 className="text-sm font-semibold text-slate-800">
                Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user.full_name}
              </p>

              <p className="text-xs text-slate-500">
                Workspace Member
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
              {getInitials(user.full_name)}
            </div>

            <button
              onClick={handleLogout}
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 lg:hidden"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">

          {/* Page Heading */}
          <section
            id="overview"
            className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-medium text-blue-600">
                WORKSPACE OVERVIEW
              </p>

              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, {firstName}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Here&apos;s what&apos;s happening with your tasks today.
              </p>
            </div>

            {/* Main Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCreateTask}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus size={17} />
                Create Task
              </button>

              <button
                onClick={() => void handleRefresh()}
                disabled={refreshing}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin" : ""}
                />

                Refresh data
              </button>
            </div>
          </section>

          {/* Task Statistics */}
          <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Tasks"
              value={statistics.total}
              description="All tasks in workspace"
              icon={ListTodo}
              iconClassName="bg-blue-50 text-blue-600"
            />

            <StatCard
              title="To Do"
              value={statistics.todo}
              description="Tasks waiting to start"
              icon={CircleDashed}
              iconClassName="bg-slate-100 text-slate-600"
            />

            <StatCard
              title="In Progress"
              value={statistics.inProgress}
              description="Currently being worked on"
              icon={Clock3}
              iconClassName="bg-blue-50 text-blue-600"
            />

            <StatCard
              title="Completed"
              value={statistics.completed}
              description="Successfully completed tasks"
              icon={CheckCircle2}
              iconClassName="bg-green-50 text-green-600"
            />
          </section>

          {/* Task Progress Analytics */}
          <TaskAnalytics tasks={tasks} />

          {/* Task Management */}
          <section
            id="tasks"
            className="mt-9 overflow-hidden rounded-xl border border-slate-200 bg-white"
          >

            {/* Section Header */}
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  All Tasks
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Manage and monitor your workspace tasks.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users size={15} />
                {users.length} registered users
              </div>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">

              <div className="relative flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search tasks or assignees..."
                  aria-label="Search tasks"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:max-w-sm"
                />
              </div>

              <div>
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as TaskStatusFilter
                    )
                  }
                  aria-label="Filter tasks by status"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-blue-500 sm:w-44"
                >
                  <option value="all">All Status</option>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Completed</option>
                </select>
              </div>
            </div>

            {/* Task Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">

                <thead>
                  <tr className="bg-slate-50/70">
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Task
                    </th>

                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Assignee
                    </th>

                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Deadline
                    </th>

                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTasks.map((task) => {
                    const assignee = users.find(
                      (item) => item.id === task.assignee_id
                    );

                    const status = statusConfig[task.status];

                    return (
                      <tr
                        key={task.id}
                        className="transition hover:bg-slate-50/70"
                      >

                        {/* Task Information */}
                        <td className="max-w-[330px] px-6 py-4">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {task.title}
                          </p>

                          <p className="mt-1 truncate text-xs text-slate-500">
                            {task.description || "No description"}
                          </p>
                        </td>

                        {/* Assignee */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                              {assignee
                                ? getInitials(assignee.full_name)
                                : "NA"}
                            </div>

                            <span className="text-sm text-slate-600">
                              {assignee?.full_name ?? "Unknown user"}
                            </span>
                          </div>
                        </td>

                        {/* Deadline */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <CalendarDays
                              size={15}
                              className="text-slate-400"
                            />

                            {formatDate(task.deadline)}
                          </div>
                        </td>

                        {/* Status - PATCH */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <select
                              value={task.status}
                              onChange={(event) =>
                                void handleStatusChange(
                                  task,
                                  event.target.value as TaskStatus
                                )
                              }
                              disabled={updatingTaskId !== null}
                              aria-label={`Update status for ${task.title}`}
                              className={`h-8 rounded-full border-0 px-3 text-xs font-semibold outline-none transition focus:ring-2 focus:ring-blue-500/20 disabled:cursor-wait disabled:opacity-60 ${status.className}`}
                            >
                              <option value="todo">
                                To Do
                              </option>

                              <option value="in_progress">
                                In Progress
                              </option>

                              <option value="done">
                                Completed
                              </option>
                            </select>

                            {updatingTaskId === task.id && (
                              <LoaderCircle
                                size={14}
                                className="animate-spin text-blue-600"
                              />
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleEditTask(task)}
                              aria-label={`Edit ${task.title}`}
                              title="Edit task"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setTaskToDelete(task)}
                              aria-label={`Delete ${task.title}`}
                              title="Delete task"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Empty State */}
              {filteredTasks.length === 0 && (
                <section
                  aria-live="polite"
                  className="flex min-h-[300px] flex-col items-center justify-center px-5 py-10 text-center"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    {tasks.length === 0 ? (
                      <ListTodo size={25} />
                    ) : (
                      <Search size={24} />
                    )}
                  </div>

                  {tasks.length === 0 ? (
                    <>
                      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                        Get started
                      </p>

                      <h4 className="mt-2 text-base font-semibold text-slate-900">
                        No tasks in your workspace yet
                      </h4>

                      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                        Create your first task to organize work, assign responsibilities, and track progress in one place.
                      </p>

                      <button
                        type="button"
                        onClick={handleCreateTask}
                        className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
                      >
                        <Plus size={16} />
                        Create your first task
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                        No results
                      </p>

                      <h4 className="mt-2 text-base font-semibold text-slate-900">
                        {search.trim() && statusFilter !== "all"
                          ? "No tasks match your search and status filter"
                          : search.trim()
                            ? "No tasks match your search"
                            : "No tasks with this status"}
                      </h4>

                      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                        {search.trim() && statusFilter !== "all"
                          ? "Try another keyword or choose a different status."
                          : search.trim()
                            ? "Check the spelling or try another task title, description, or assignee."
                            : "Choose another status or clear the filter to see all tasks."}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                        }}
                        className="mt-5 inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-500/10"
                      >
                        {search.trim() && statusFilter !== "all"
                          ? "Clear search and filter"
                          : search.trim()
                            ? "Clear search"
                            : "Show all tasks"}
                      </button>
                    </>
                  )}
                </section>
              )}
            </div>

            {/* Table Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
              <p className="text-xs text-slate-500">
                Showing {filteredTasks.length} of {tasks.length} tasks
              </p>

              <p className="text-xs text-slate-400">
                {users.length} registered users
              </p>
            </div>
          </section>

          {/* Dashboard Footer */}
          <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
            <p>Moonlay Task Management</p>

            <p>Workspace Dashboard</p>
          </footer>
        </div>
      </main>

      {/* Create / Edit Task Modal */}
      <TaskFormModal
        open={isTaskModalOpen}
        users={users}
        task={editingTask}
        onClose={handleCloseTaskModal}
        onSaved={handleTaskSaved}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteTaskDialog
        task={taskToDelete}
        isDeleting={isDeleting}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={() => void handleDeleteTask()}
      />
    </div>
  );
}
