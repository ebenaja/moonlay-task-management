"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
  LogOut,
  Menu,
  Search,
  UserRound,
} from "lucide-react";

import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import { TOKEN_KEY } from "@/lib/api";
import { getCurrentUser, logout } from "@/services/auth.service";
import { getTasks } from "@/services/task.service";
import { getUsers } from "@/services/user.service";
import type { User } from "@/types/auth";
import type { Task } from "@/types/task";

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatUpdatedAt(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function CompletedTasksPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    if (!sessionStorage.getItem(TOKEN_KEY)) {
      logout();
      router.replace("/login");
      setLoading(false);
      return;
    }

    try {
      const [currentUser, taskData, userData] = await Promise.all([
        getCurrentUser(),
        getTasks(),
        getUsers(),
      ]);
      setUser(currentUser);
      setTasks(taskData);
      setUsers(userData);
      setError("");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        logout();
        router.replace("/login");
        return;
      }
      setError(
        "Riwayat task tidak dapat dimuat. Periksa koneksi backend lalu coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const completedTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks
      .filter((task) => task.status === "done")
      .filter((task) => {
        if (!query) return true;
        const assignee = users.find((item) => item.id === task.assignee_id);
        return (
          task.title.toLowerCase().includes(query) ||
          task.description.toLowerCase().includes(query) ||
          (assignee?.full_name ?? "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const aDate = a.updated_at ? new Date(a.updated_at).getTime() : 0;
        const bDate = b.updated_at ? new Date(b.updated_at).getTime() : 0;
        return bDate - aDate;
      });
  }, [tasks, users, search]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500 shadow-sm">
          <LoaderCircle size={18} className="animate-spin text-blue-600" />
          Memuat riwayat task...
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <p className="text-sm text-slate-600">
            {error || "Sesi pengguna tidak tersedia."}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <LogOut size={15} />
            Login kembali
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f6f8fc]">
      <DashboardSidebar
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      <main className="min-w-0 flex-1">
        <header className="flex min-h-[76px] items-center justify-between border-b border-slate-200/80 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 lg:hidden"
            >
              <Menu size={19} />
            </button>
            <div>
              <p className="text-[11px] text-slate-400">Workspace / Completed Tasks</p>
              <h1 className="text-sm font-semibold text-slate-800">Completed Tasks</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">{user.full_name}</p>
              <p className="text-xs text-slate-500">Workspace Member</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xs font-bold text-blue-700">
              {getInitials(user.full_name)}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 lg:hidden"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">
          <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-emerald-600">WORKSPACE RECORDS</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                Riwayat task selesai
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Daftar task workspace yang saat ini berstatus selesai. Data diambil langsung dari PostgreSQL.
              </p>
            </div>
            <div className="flex h-14 items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-4 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={19} />
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900">{tasks.filter((task) => task.status === "done").length}</p>
                <p className="text-[11px] text-slate-500">Completed tasks</p>
              </div>
            </div>
          </section>

          <section className="mt-7 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                <ClipboardCheck size={18} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-blue-900">Semua status task tetap tersimpan</h3>
                <p className="mt-1 text-sm leading-6 text-blue-800/80">
                  Task yang belum selesai tidak dihapus atau dipindahkan. Status <strong>To Do</strong>, <strong>In Progress</strong>, dan <strong>Completed</strong> tetap tersimpan pada tabel tasks. Buka All Tasks untuk melihat atau memperbarui task yang masih berjalan.
                </p>
              </div>
            </div>
          </section>

          <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Daftar task selesai</h3>
                <p className="mt-1 text-sm text-slate-500">{completedTasks.length} task ditampilkan</p>
              </div>
              <div className="relative w-full sm:max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari judul, deskripsi, atau assignee..."
                  aria-label="Cari completed tasks"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            {error && (
              <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
                <button type="button" onClick={() => void loadData()} className="ml-2 font-semibold underline">Coba lagi</button>
              </div>
            )}

            {completedTasks.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-slate-50/80">
                    <tr>
                      <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Task</th>
                      <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Assignee</th>
                      <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Deadline</th>
                      <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Terakhir diperbarui</th>
                      <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {completedTasks.map((task) => {
                      const assignee = users.find((item) => item.id === task.assignee_id);
                      return (
                        <tr key={task.id} className="transition hover:bg-slate-50/70">
                          <td className="max-w-[360px] px-6 py-4">
                            <p className="truncate text-sm font-semibold text-slate-800">{task.title}</p>
                            <p className="mt-1 truncate text-xs text-slate-500">{task.description || "No description"}</p>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                                {assignee ? getInitials(assignee.full_name) : <UserRound size={13} />}
                              </span>
                              <span className="text-sm text-slate-600">{assignee?.full_name ?? "Unknown user"}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                              <CalendarDays size={14} className="text-slate-400" />
                              {formatDate(task.deadline)}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">{formatUpdatedAt(task.updated_at)}</td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 size={13} />
                              Completed
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center px-5 py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <ClipboardCheck size={25} />
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-900">
                  {search ? "Tidak ada task yang cocok" : "Belum ada task yang selesai"}
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  {search
                    ? "Coba kata kunci lain untuk mencari task yang selesai."
                    : "Task akan muncul di sini setelah statusnya diubah menjadi Completed."}
                </p>
                <Link href="/dashboard#tasks" className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700">
                  <ArrowLeft size={15} />
                  Lihat semua task
                </Link>
              </div>
            )}
            <div className="flex flex-col gap-2 border-t border-slate-100 px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <span>Data sinkron dengan database workspace.</span>
              <Link href="/dashboard#tasks" className="font-semibold text-blue-600 hover:text-blue-700">Buka All Tasks</Link>
            </div>
          </section>

          <footer className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-400">
            Moonlay Task Management · Workspace Records
          </footer>
        </div>
      </main>
    </div>
  );
}
