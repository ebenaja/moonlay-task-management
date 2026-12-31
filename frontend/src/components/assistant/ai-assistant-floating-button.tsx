"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Sparkles } from "lucide-react";

/**
 * Persistent shortcut to Moonlay AI Assistant.
 * Visible on authenticated workspace routes, but hidden on the assistant page
 * itself and outside the dashboard area.
 */
export default function AIAssistantFloatingButton() {
  const pathname = usePathname();

  const isWorkspaceRoute = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isAssistantRoute = pathname === "/dashboard/chat";

  if (!isWorkspaceRoute || isAssistantRoute) return null;

  return (
    <>
      <style>{`
        @keyframes moonlay-ai-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }
        @keyframes moonlay-ai-glow {
          0%, 100% { opacity: .24; transform: scale(.88); }
          50% { opacity: .62; transform: scale(1.12); }
        }
        .moonlay-ai-float { animation: moonlay-ai-float 3.4s ease-in-out infinite; }
        .moonlay-ai-glow { animation: moonlay-ai-glow 2.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .moonlay-ai-float, .moonlay-ai-glow { animation: none !important; }
        }
      `}</style>

      <Link
        href="/dashboard/chat"
        aria-label="Buka Moonlay AI Assistant"
        title="Buka Moonlay AI Assistant"
        className="group fixed bottom-6 right-6 z-[80] inline-flex h-[62px] w-[62px] items-center justify-center rounded-full bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white shadow-[0_12px_34px_-10px_rgba(37,99,235,0.75)] outline-none transition duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-[0_16px_40px_-10px_rgba(37,99,235,0.8)] focus-visible:ring-4 focus-visible:ring-blue-500/30 sm:bottom-8 sm:right-8 moonlay-ai-float"
      >
        <span
          aria-hidden="true"
          className="moonlay-ai-glow absolute -inset-2 rounded-full border border-blue-400/50 bg-blue-400/10"
        />
        <span className="absolute inset-1 rounded-full border border-white/20" />
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/12">
          <Bot size={26} strokeWidth={1.9} />
          <Sparkles
            size={12}
            className="absolute -right-1 -top-1 text-cyan-100 drop-shadow"
          />
        </span>
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 px-1 text-[9px] font-bold leading-none text-white shadow-sm">
          AI
        </span>
        <span className="pointer-events-none absolute right-[calc(100%+12px)] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
          Chat dengan Moonlay AI
          <span className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-slate-900" />
        </span>
      </Link>
    </>
  );
}
