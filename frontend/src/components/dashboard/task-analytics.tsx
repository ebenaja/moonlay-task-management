"use client";

import { useMemo } from "react";
import type { ElementType } from "react";

import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ListTodo,
  TrendingUp,
} from "lucide-react";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import type { Task, TaskStatus } from "@/types/task";

// ======================================================
// TYPES
// ======================================================

interface TaskAnalyticsProps {
  tasks: Task[];
}

interface StatusData {
  name: string;
  value: number;
  color: string;
}

// ======================================================
// STATUS CONFIGURATION
// ======================================================

const statusConfig: Record<
  TaskStatus,
  {
    label: string;
    badge: string;
    dot: string;
  }
> = {
  todo: {
    label: "To Do",
    badge: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  },

  in_progress: {
    label: "In Progress",
    badge: "bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
  },

  done: {
    label: "Completed",
    badge: "bg-green-50 text-green-700",
    dot: "bg-green-500",
  },
};

// ======================================================
// DATE HELPERS
// ======================================================

function parseLocalDate(
  value: string | null | undefined
): Date | null {
  if (!value) return null;

  const parts = value.slice(0, 10).split("-").map(Number);

  if (
    parts.length !== 3 ||
    parts.some((part) => !Number.isFinite(part))
  ) {
    return null;
  }

  const [year, month, day] = parts;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDate(value: string | null | undefined) {
  const date = parseLocalDate(value);

  if (!date) return "No deadline";

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function isOverdue(task: Task): boolean {
  if (task.status === "done") return false;

  const deadline = parseLocalDate(task.deadline);

  if (!deadline) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return deadline.getTime() < today.getTime();
}

// ======================================================
// DEADLINE CARD
// ======================================================

interface DeadlineCardProps {
  title: string;
  value: number;
  description: string;
  icon: ElementType;
  iconClassName: string;
}

function DeadlineCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
}: DeadlineCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconClassName}`}
        >
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function TaskAnalytics({
  tasks,
}: TaskAnalyticsProps) {

  // ----------------------------------------------------
  // CALCULATE ANALYTICS
  // ----------------------------------------------------

  const analytics = useMemo(() => {
    const total = tasks.length;

    const todo = tasks.filter(
      (task) => task.status === "todo"
    ).length;

    const inProgress = tasks.filter(
      (task) => task.status === "in_progress"
    ).length;

    const completed = tasks.filter(
      (task) => task.status === "done"
    ).length;

    const progress =
      total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let overdue = 0;
    let dueToday = 0;
    let upcoming = 0;
    let noDeadline = 0;

    tasks.forEach((task) => {
      // Completed tasks are not counted as pending deadlines.
      if (task.status === "done") return;

      const deadline = parseLocalDate(task.deadline);

      if (!deadline) {
        noDeadline += 1;
        return;
      }

      const difference =
        deadline.getTime() - today.getTime();

      if (difference < 0) {
        overdue += 1;
      } else if (difference === 0) {
        dueToday += 1;
      } else {
        upcoming += 1;
      }
    });

    const statusData: StatusData[] = [
      {
        name: "To Do",
        value: todo,
        color: "#94A3B8",
      },
      {
        name: "In Progress",
        value: inProgress,
        color: "#3B82F6",
      },
      {
        name: "Completed",
        value: completed,
        color: "#22C55E",
      },
    ];

    return {
      total,
      todo,
      inProgress,
      completed,
      progress,
      remaining: total - completed,
      overdue,
      dueToday,
      upcoming,
      noDeadline,
      statusData,
    };
  }, [tasks]);

  // ----------------------------------------------------
  // ORDER TASKS BY PRIORITY AND DEADLINE
  // ----------------------------------------------------

  const prioritizedTasks = useMemo(() => {
    return [...tasks]
      .sort((a, b) => {
        // Active tasks appear before completed tasks.
        if (a.status === "done" && b.status !== "done") {
          return 1;
        }

        if (a.status !== "done" && b.status === "done") {
          return -1;
        }

        const dateA = parseLocalDate(a.deadline);
        const dateB = parseLocalDate(b.deadline);

        if (!dateA && !dateB) return 0;
        if (!dateA) return 1;
        if (!dateB) return -1;

        return dateA.getTime() - dateB.getTime();
      })
      .slice(0, 5);
  }, [tasks]);

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <section className="mt-9 space-y-6">

      {/* ================================================
          OVERALL TASK PROGRESS
      ================================================= */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Completion Progress */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Overall Task Progress
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Workspace completion overview
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp size={19} />
            </div>
          </div>

          <div className="mt-7 flex items-end justify-between gap-4">

            <div>
              <h3 className="text-5xl font-bold tracking-tight text-slate-900">
                {analytics.progress}
                <span className="text-2xl font-semibold text-slate-400">
                  %
                </span>
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Completion rate
              </p>
            </div>

            <div className="pb-1 text-right">
              <p className="text-sm font-semibold text-slate-800">
                {analytics.completed} of {analytics.total}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Tasks completed
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div
            className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Overall task completion"
            aria-valuenow={analytics.progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{
                width: `${analytics.progress}%`,
              }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2
                size={15}
                className="text-green-600"
              />

              <span className="text-xs text-slate-500">
                {analytics.completed} completed
              </span>
            </div>

            <span className="text-xs font-medium text-slate-600">
              {analytics.remaining} remaining
            </span>
          </div>

          {analytics.total === 0 && (
            <p className="mt-4 text-xs text-slate-400">
              Create your first task to start tracking progress.
            </p>
          )}
        </section>

        {/* Task Status Distribution */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">

          <div>
            <p className="text-sm font-semibold text-slate-900">
              Task Status Distribution
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Distribution of tasks by current status
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_1fr]">

            {/* Donut Chart */}
            <div
              className="relative h-[210px] w-full"
              role="img"
              aria-label={`Task distribution: ${analytics.todo} to do, ${analytics.inProgress} in progress, ${analytics.completed} completed`}
            >
              {analytics.total > 0 ? (
                <>
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <PieChart>
                      <Pie
                        data={analytics.statusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={59}
                        outerRadius={83}
                        paddingAngle={4}
                        stroke="none"
                      >
                        {analytics.statusData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-slate-900">
                      {analytics.total}
                    </span>

                    <span className="mt-1 text-xs text-slate-500">
                      Total Tasks
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <div className="flex h-40 w-40 flex-col items-center justify-center rounded-full border-[18px] border-slate-100">
                    <span className="text-3xl font-bold text-slate-900">
                      0
                    </span>

                    <span className="mt-1 text-xs text-slate-500">
                      No Tasks
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Chart Legend */}
            <div className="space-y-5">
              {analytics.statusData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: item.color,
                      }}
                    />

                    <span className="text-sm text-slate-600">
                      {item.name}
                    </span>
                  </div>

                  <span className="text-sm font-semibold text-slate-800">
                    {item.value}
                  </span>
                </div>
              ))}

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-400">
                  Based on current task statuses.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================
          DEADLINE OVERVIEW
      ================================================= */}

      <section>
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Deadline Overview
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Monitor deadlines and identify tasks that need attention.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

          <DeadlineCard
            title="Overdue"
            value={analytics.overdue}
            description="Past deadline, not completed"
            icon={AlertCircle}
            iconClassName="bg-red-50 text-red-600"
          />

          <DeadlineCard
            title="Due Today"
            value={analytics.dueToday}
            description="Tasks due today"
            icon={CalendarClock}
            iconClassName="bg-amber-50 text-amber-600"
          />

          <DeadlineCard
            title="Upcoming"
            value={analytics.upcoming}
            description="Future deadlines"
            icon={CalendarDays}
            iconClassName="bg-blue-50 text-blue-600"
          />

          <DeadlineCard
            title="Completed"
            value={analytics.completed}
            description="Successfully completed"
            icon={CheckCircle2}
            iconClassName="bg-green-50 text-green-600"
          />
        </div>

        {analytics.noDeadline > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            {analytics.noDeadline} active task(s) do not have a valid deadline.
          </p>
        )}
      </section>

      {/* ================================================
          TASK PROGRESS OVERVIEW
      ================================================= */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">

        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">

          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Task Progress Overview
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Current status and upcoming task deadlines.
            </p>
          </div>

          <span className="text-xs text-slate-400">
            Showing {prioritizedTasks.length} of {tasks.length} tasks
          </span>
        </div>

        {prioritizedTasks.length > 0 ? (
          <div className="divide-y divide-slate-100">

            {prioritizedTasks.map((task) => {
              const status = statusConfig[task.status];
              const overdue = isOverdue(task);

              return (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/60 sm:flex-row sm:items-center sm:px-6"
                >
                  {/* Task Information */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${status.dot}`}
                      />

                      <h4 className="truncate text-sm font-semibold text-slate-800">
                        {task.title}
                      </h4>
                    </div>

                    <p className="mt-1 truncate pl-4 text-xs text-slate-500">
                      {task.description || "No description"}
                    </p>
                  </div>

                  {/* Status and Deadline */}
                  <div className="flex items-center gap-4 sm:gap-6">

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${status.badge}`}
                    >
                      {status.label}
                    </span>

                    <div
                      className={`flex min-w-[115px] items-center gap-2 text-xs ${
                        overdue
                          ? "font-medium text-red-600"
                          : "text-slate-500"
                      }`}
                    >
                      <CalendarDays size={14} />

                      <span>
                        {formatDate(task.deadline)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <ListTodo size={23} />
            </div>

            <h4 className="mt-4 text-sm font-semibold text-slate-800">
              No task progress available
            </h4>

            <p className="mt-1 text-sm text-slate-500">
              Create tasks to see their progress here.
            </p>
          </div>
        )}
      </section>
    </section>
  );
}
