"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  CheckSquare,
  LayoutDashboard,
  ListTodo,
  LogOut,
  X,
} from "lucide-react";

import type { User } from "@/types/auth";

interface DashboardSidebarProps {
  user: User;
  onLogout: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

interface SidebarContentProps {
  user: User;
  onLogout: () => void;
  onNavigate: () => void;
  mobile?: boolean;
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

function SidebarContent({
  user,
  onLogout,
  onNavigate,
  mobile = false,
}: SidebarContentProps) {
  const pathname = usePathname();
  const isOverviewActive = pathname === "/dashboard";
  const isChatActive = pathname.startsWith("/dashboard/chat");
  const isCompletedActive = pathname.startsWith("/dashboard/completed");

  const activeClass = "bg-blue-50 text-blue-700";
  const inactiveClass =
    "text-slate-600 hover:bg-slate-50 hover:text-slate-900";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
            M
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              MOONLAY
            </h1>
            <p className="text-[11px] tracking-wide text-slate-500">
              TASK MANAGEMENT
            </p>
          </div>
        </div>
        {mobile && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-7">
        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        <nav className="space-y-1" aria-label="Workspace navigation">
          <Link
            href="/dashboard#overview"
            onClick={onNavigate}
            aria-current={isOverviewActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isOverviewActive ? activeClass : inactiveClass}`}
          >
            <LayoutDashboard size={18} />
            Overview
          </Link>
          <Link
            href="/dashboard#tasks"
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${inactiveClass}`}
          >
            <ListTodo size={18} />
            All Tasks
          </Link>
          <Link
            href="/dashboard/chat"
            onClick={onNavigate}
            aria-current={isChatActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isChatActive ? activeClass : inactiveClass}`}
          >
            <Bot size={18} />
            AI Assistant
          </Link>
        </nav>

        <div className="mt-9 border-t border-slate-100 pt-6">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace Info
          </p>
          <div className="space-y-1">
            <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
              <CheckSquare size={18} className="text-slate-400" />
              <span className="text-sm text-slate-600">Task Management</span>
            </div>
            <Link
              href="/dashboard/completed"
              onClick={onNavigate}
              aria-current={isCompletedActive ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isCompletedActive ? activeClass : inactiveClass}`}
            >
              <CheckCircle2 size={18} />
              Completed Tasks
            </Link>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-100 p-4">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
            {getInitials(user.full_name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user.full_name}
            </p>
            <p className="truncate text-xs text-slate-500" title={user.email}>
              {user.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function DashboardSidebar({
  user,
  onLogout,
  mobileOpen,
  onMobileClose,
}: DashboardSidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onMobileClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onMobileClose]);

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <SidebarContent
          user={user}
          onLogout={onLogout}
          onNavigate={() => {}}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={onMobileClose}
            className="absolute inset-0 h-full w-full cursor-default bg-slate-950/40 backdrop-blur-[2px]"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col border-r border-slate-200 bg-white shadow-2xl">
            <SidebarContent
              user={user}
              onLogout={onLogout}
              onNavigate={onMobileClose}
              mobile
            />
          </aside>
        </div>
      )}
    </>
  );
}
