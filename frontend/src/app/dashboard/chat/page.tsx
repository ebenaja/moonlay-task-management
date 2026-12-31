"use client";

import axios from "axios";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  WandSparkles,
  ListTodo,
} from "lucide-react";

import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import { TOKEN_KEY } from "@/lib/api";
import { getCurrentUser, logout } from "@/services/auth.service";
import {
  createChatConversation,
  deleteChatConversation,
  getChatConversations,
  getChatMessages,
  sendChatMessage,
} from "@/services/chat.service";
import type { User } from "@/types/auth";
import type { ChatConversation, ChatMessageRecord } from "@/types/chat";

const suggestedPrompts = [
  {
    title: "Task belum selesai",
    description: "Lihat pekerjaan yang masih perlu ditangani.",
    prompt: "Tampilkan semua task yang statusnya belum selesai.",
    icon: ListTodo,
  },
  {
    title: "Ringkasan task",
    description: "Ketahui jumlah task yang sudah selesai.",
    prompt: "Berapa jumlah task yang sudah selesai?",
    icon: CheckCircle2,
  },
  {
    title: "Deadline hari ini",
    description: "Periksa task yang jatuh tempo hari ini.",
    prompt: "Tugas apa saja yang deadlinenya hari ini?",
    icon: CalendarDays,
  },
  {
    title: "Cari penanggung jawab",
    description: "Temukan assignee berdasarkan judul task.",
    prompt: "Siapa assignee dari task Design error Handling V3 Testing?",
    icon: Users,
  },
];

function makeLocalMessage(
  role: ChatMessageRecord["role"],
  content: string,
): ChatMessageRecord {
  return {
    id: `local-${crypto.randomUUID()}`,
    role,
    content,
    created_at: new Date().toISOString(),
  };
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatClock(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatConversationDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  return sameDay
    ? formatClock(value)
    : new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
      }).format(date);
}

function getRequestErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return "Tidak dapat terhubung ke server. Periksa koneksi dan pastikan backend berjalan.";
    }
    const responseData = error.response.data as
      | { detail?: unknown }
      | undefined;
    if (typeof responseData?.detail === "string") return responseData.detail;
    if (error.response.status === 503) {
      return "Layanan AI sedang tidak tersedia. Silakan coba kembali.";
    }
  }
  return "Terjadi kesalahan saat memproses pesan. Silakan coba kembali.";
}

export default function ChatPage() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [user, setUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState("");
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [sending, setSending] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [pageError, setPageError] = useState("");
  const [sendError, setSendError] = useState("");
  const [retryMessage, setRetryMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAccountAndHistory() {
      if (!sessionStorage.getItem(TOKEN_KEY)) {
        logout();
        router.replace("/login");
        if (active) setLoadingUser(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        if (!active) return;
        setUser(currentUser);
        setLoadingUser(false);

        const history = await getChatConversations();
        if (!active) return;
        setConversations(history);

        if (history.length > 0) {
          const latest = history[0];
          setActiveConversationId(latest.id);
          setLoadingMessages(true);
          const storedMessages = await getChatMessages(latest.id);
          if (active) setMessages(storedMessages);
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          logout();
          router.replace("/login");
          return;
        }
        if (active) {
          setPageError(
            "Riwayat AI Assistant tidak dapat dimuat. Periksa koneksi backend dan coba muat ulang halaman.",
          );
        }
      } finally {
        if (active) {
          setLoadingUser(false);
          setLoadingHistory(false);
          setLoadingMessages(false);
        }
      }
    }

    void loadAccountAndHistory();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  async function refreshConversationList() {
    try {
      const history = await getChatConversations();
      setConversations(history);
    } catch {
      // A successful chat response should remain visible even if refreshing
      // the sidebar history temporarily fails.
    }
  }

  async function handleNewConversation() {
    if (sending || creatingConversation) return;
    setCreatingConversation(true);
    setSendError("");
    setRetryMessage("");
    try {
      const conversation = await createChatConversation();
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ]);
      setActiveConversationId(conversation.id);
      setMessages([]);
      setInput("");
      textareaRef.current?.focus();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        handleLogout();
        return;
      }
      setSendError(getRequestErrorMessage(error));
    } finally {
      setCreatingConversation(false);
    }
  }

  async function handleSelectConversation(conversation: ChatConversation) {
    if (sending || loadingMessages || conversation.id === activeConversationId) return;
    setActiveConversationId(conversation.id);
    setMessages([]);
    setSendError("");
    setRetryMessage("");
    setLoadingMessages(true);
    try {
      const storedMessages = await getChatMessages(conversation.id);
      setMessages(storedMessages);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        handleLogout();
        return;
      }
      setSendError(getRequestErrorMessage(error));
    } finally {
      setLoadingMessages(false);
    }
  }

  async function handleDeleteConversation(
    event: MouseEvent<HTMLButtonElement>,
    conversation: ChatConversation,
  ) {
    event.stopPropagation();
    if (sending) return;
    const accepted = window.confirm(
      `Hapus percakapan "${conversation.title}" beserta seluruh pesannya?`,
    );
    if (!accepted) return;

    try {
      await deleteChatConversation(conversation.id);
      setConversations((current) => current.filter((item) => item.id !== conversation.id));
      if (activeConversationId === conversation.id) {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        handleLogout();
        return;
      }
      setSendError(getRequestErrorMessage(error));
    }
  }

  async function submitMessage(rawMessage: string, appendUserMessage: boolean) {
    const message = rawMessage.trim();
    if (!message || sending || message.length > 2000) return;

    setSendError("");
    setInput("");
    setSending(true);

    try {
      let conversationId = activeConversationId;
      if (conversationId === null) {
        const conversation = await createChatConversation();
        conversationId = conversation.id;
        setActiveConversationId(conversation.id);
        setConversations((current) => [
          conversation,
          ...current.filter((item) => item.id !== conversation.id),
        ]);
      }

      if (appendUserMessage) {
        setMessages((current) => [...current, makeLocalMessage("user", message)]);
      }

      const response = await sendChatMessage(message, conversationId);
      setMessages((current) => [
        ...current,
        makeLocalMessage("assistant", response.answer),
      ]);
      setRetryMessage("");
      await refreshConversationList();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        handleLogout();
        return;
      }
      setRetryMessage(message);
      setSendError(getRequestErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitMessage(input, true);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitMessage(input, true);
    }
  }

  const activeConversation = conversations.find(
    (item) => item.id === activeConversationId,
  );

  if (loadingUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500 shadow-sm">
          <LoaderCircle size={18} className="animate-spin text-blue-600" />
          Memuat workspace...
        </div>
      </main>
    );
  }

  if (pageError || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
        <section role="alert" className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Bot size={25} />
          </div>
          <h1 className="mt-5 text-xl font-semibold text-slate-900">AI Assistant tidak dapat dibuka</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{pageError || "Sesi pengguna tidak tersedia. Silakan login kembali."}</p>
          <button type="button" onClick={handleLogout} className="mt-7 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700">
            <LogOut size={15} /> Login kembali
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

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[76px] items-center justify-between border-b border-slate-200/80 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileSidebarOpen(true)} aria-label="Buka menu navigasi" aria-expanded={mobileSidebarOpen} className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition hover:bg-blue-100 lg:hidden">
              <Menu size={19} />
            </button>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Workspace <span className="px-1 text-slate-300">/</span> AI Assistant</p>
              <h1 className="text-sm font-semibold text-slate-800">AI Assistant</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">{user.full_name}</p>
              <p className="text-xs text-slate-500">Workspace Member</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xs font-bold text-blue-700">{initials(user.full_name)}</div>
            <button type="button" onClick={handleLogout} aria-label="Sign out" className="rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 lg:hidden"><LogOut size={18} /></button>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-6 sm:px-7 sm:py-8 xl:px-9">
          <section className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 md:flex-row md:items-end">
            <div className="max-w-3xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700 shadow-sm"><Sparkles size={13} /> Moonlay workspace AI</div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Halo, {user.full_name.split(" ")[0]}. Ada yang bisa dibantu?</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-[15px]">Tanyakan progres pekerjaan, daftar task, deadline, atau penanggung jawab. Riwayat percakapan disimpan berdasarkan akun yang sedang login.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Gemini AI aktif</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600"><ShieldCheck size={14} className="text-slate-400" /> Akses baca saja</span>
            </div>
          </section>

          <div className="grid flex-1 gap-5 xl:grid-cols-[250px_minmax(0,1fr)_270px]">
            {/* Account-scoped conversation history */}
            <aside className="flex max-h-[720px] min-h-[220px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Riwayat percakapan</h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">Tersimpan di akun ini</p>
                </div>
                <button type="button" onClick={() => void handleNewConversation()} disabled={creatingConversation || sending} aria-label="Buat percakapan baru" title="Percakapan baru" className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50">
                  {creatingConversation ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={17} />}
                </button>
              </div>
              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
                {loadingHistory ? (
                  <div className="flex items-center justify-center gap-2 px-3 py-8 text-xs text-slate-400"><LoaderCircle size={15} className="animate-spin" /> Memuat riwayat...</div>
                ) : conversations.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <MessageSquare size={22} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-xs font-semibold text-slate-600">Belum ada percakapan</p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-400">Percakapan baru akan tersimpan otomatis di akun kamu.</p>
                  </div>
                ) : conversations.map((conversation) => {
                  const selected = conversation.id === activeConversationId;
                  return (
                    <div key={conversation.id} className={`group flex items-center gap-1 rounded-xl transition ${selected ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                      <button type="button" onClick={() => void handleSelectConversation(conversation)} disabled={sending || loadingMessages} className="min-w-0 flex-1 px-3 py-3 text-left disabled:cursor-wait">
                        <span className={`block truncate text-xs font-semibold ${selected ? "text-blue-700" : "text-slate-700"}`}>{conversation.title}</span>
                        <span className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400"><Clock3 size={11} /> {formatConversationDate(conversation.updated_at)}</span>
                      </button>
                      <button type="button" onClick={(event) => void handleDeleteConversation(event, conversation)} aria-label={`Hapus percakapan ${conversation.title}`} title="Hapus percakapan" className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 opacity-100 transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-slate-100 px-4 py-3 text-[10px] leading-4 text-slate-400">Riwayat hanya dapat dilihat oleh akun pemilik percakapan.</div>
            </aside>

            {/* Conversation panel */}
            <section className="flex min-h-[650px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_40px_-28px_rgba(15,23,42,0.28)]">
              <div className="flex min-h-[76px] items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20"><WandSparkles size={20} /><span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" /></div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">{activeConversation?.title || "Moonlay AI Assistant"}</h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Percakapan tersimpan ke database</p>
                  </div>
                </div>
                <button type="button" onClick={() => void handleNewConversation()} disabled={creatingConversation || sending} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"><Plus size={15} /><span className="hidden sm:inline">Percakapan baru</span><span className="sm:hidden">Baru</span></button>
              </div>

              <div className="flex min-h-[490px] flex-1 flex-col overflow-y-auto bg-[linear-gradient(180deg,#f8faff_0%,#f8fafc_100%)] px-4 py-5 sm:px-6 sm:py-7" aria-live="polite" aria-relevant="additions">
                {loadingMessages ? (
                  <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-400"><LoaderCircle size={17} className="animate-spin text-blue-600" /> Memuat pesan percakapan...</div>
                ) : messages.length === 0 ? (
                  <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-5">
                    <div className="mx-auto flex max-w-xl flex-col items-center text-center">
                      <div className="flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-white text-blue-600 shadow-[0_8px_30px_-12px_rgba(37,99,235,0.35)] ring-1 ring-blue-100"><Bot size={33} strokeWidth={1.7} /></div>
                      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Your workspace companion</p>
                      <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Mulai percakapan dengan Moonlay AI</h3>
                      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Saya dapat membantu menemukan informasi task dan merangkum kondisi pekerjaan berdasarkan data yang tersedia.</p>
                    </div>
                    <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {suggestedPrompts.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button key={item.title} type="button" onClick={() => void submitMessage(item.prompt, true)} disabled={sending || creatingConversation} className="group flex min-h-[92px] items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white"><Icon size={17} /></span>
                            <span><span className="block text-xs font-semibold text-slate-800">{item.title}</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">{item.description}</span></span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
                    {messages.map((message) => {
                      const fromUser = message.role === "user";
                      return (
                        <div key={message.id} className={`flex items-end gap-2.5 ${fromUser ? "justify-end" : "justify-start"}`}>
                          {!fromUser && <div className="mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm"><Bot size={16} /></div>}
                          <div className={`max-w-[88%] sm:max-w-[82%] ${fromUser ? "order-first" : ""}`}>
                            <div className={`rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${fromUser ? "rounded-br-md bg-blue-600 text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-700"}`}>
                              {fromUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <div className="prose prose-sm max-w-none break-words prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-strong:text-slate-900 prose-a:text-blue-600"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>}
                            </div>
                            <p className={`mt-1.5 text-[10px] text-slate-400 ${fromUser ? "text-right" : "text-left"}`}>{formatClock(message.created_at)}</p>
                          </div>
                          {fromUser && <div className="mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500"><UserRound size={15} /></div>}
                        </div>
                      );
                    })}
                    {sending && (
                      <div className="flex items-end gap-2.5"><div className="mb-5 flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white"><Bot size={16} /></div><div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm"><div className="flex items-center gap-1.5"><span className="h-2 w-2 animate-bounce rounded-full bg-blue-400 [animation-delay:-0.2s]" /><span className="h-2 w-2 animate-bounce rounded-full bg-blue-400 [animation-delay:-0.1s]" /><span className="h-2 w-2 animate-bounce rounded-full bg-blue-400" /><span className="ml-2 text-xs text-slate-400">Moonlay AI sedang berpikir...</span></div></div></div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-white p-4 sm:px-6 sm:py-5">
                {sendError && (
                  <div role="alert" className="mb-3 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 sm:flex-row sm:items-center sm:justify-between">
                    <span>{sendError}</span>
                    {retryMessage && <button type="button" onClick={() => void submitMessage(retryMessage, false)} disabled={sending} className="shrink-0 font-semibold underline disabled:opacity-50">Coba lagi</button>}
                  </div>
                )}
                <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-500/10">
                  <textarea ref={textareaRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleInputKeyDown} placeholder="Tulis pertanyaan tentang task..." rows={2} maxLength={2000} disabled={sending || loadingMessages} className="max-h-36 min-h-[52px] w-full resize-y bg-transparent px-3 py-2 text-sm leading-6 text-slate-700 outline-none placeholder:text-slate-400 disabled:opacity-60" />
                  <div className="flex items-center justify-between gap-3 px-2 pb-1">
                    <p className="text-[10px] text-slate-400">Enter untuk mengirim · Shift + Enter untuk baris baru</p>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] tabular-nums text-slate-400">{input.length}/2000</span>
                      <button type="submit" disabled={!input.trim() || sending || input.length > 2000} aria-label="Kirim pesan" className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none">{sending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}<span className="hidden sm:inline">Kirim</span></button>
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-center text-[10px] text-slate-400">Pesan dan jawaban tersimpan pada akun yang sedang login.</p>
              </form>
            </section>

            {/* Help panel */}
            <aside className="space-y-4">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2.5"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Sparkles size={17} /></div><div><h3 className="text-sm font-semibold text-slate-900">Yang bisa dibantu</h3><p className="text-[11px] text-slate-500">Tanyakan dengan bahasa sehari-hari</p></div></div>
                <div className="mt-4 space-y-3">
                  <div className="flex gap-3"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-600" /><div><p className="text-xs font-semibold text-slate-700">Status dan progres</p><p className="mt-0.5 text-[11px] leading-5 text-slate-500">Ringkasan task selesai, tertunda, dan sedang dikerjakan.</p></div></div>
                  <div className="flex gap-3"><CalendarDays size={17} className="mt-0.5 shrink-0 text-blue-600" /><div><p className="text-xs font-semibold text-slate-700">Deadline pekerjaan</p><p className="mt-0.5 text-[11px] leading-5 text-slate-500">Task yang jatuh tempo hari ini dan informasi tenggat.</p></div></div>
                  <div className="flex gap-3"><Users size={17} className="mt-0.5 shrink-0 text-blue-600" /><div><p className="text-xs font-semibold text-slate-700">Penanggung jawab</p><p className="mt-0.5 text-[11px] leading-5 text-slate-500">Cari assignee dari nama atau judul task.</p></div></div>
                </div>
              </section>
              <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-5 shadow-sm">
                <div className="flex items-center gap-2 text-blue-700"><ShieldCheck size={17} /><h3 className="text-sm font-semibold">Data workspace terlindungi</h3></div>
                <p className="mt-3 text-xs leading-5 text-slate-600">Riwayat percakapan dipisahkan berdasarkan akun. Assistant hanya membaca informasi task dan tidak dapat membuat, mengubah, atau menghapus task.</p>
                <div className="mt-4 border-t border-blue-100 pt-3 text-xs font-medium text-blue-700">Riwayat AI tersimpan per akun</div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2"><MessageSquare size={17} className="text-amber-500" /><h3 className="text-sm font-semibold text-slate-900">Tips bertanya</h3></div>
                <p className="mt-2 text-xs leading-5 text-slate-500">Sebutkan judul task secara spesifik saat menanyakan assignee. Untuk pertanyaan lanjutan, lanjutkan pada percakapan yang sama agar konteks diskusi mudah ditemukan kembali.</p>
              </section>
            </aside>
          </div>

          <footer className="mt-7 flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-[11px] text-slate-400 sm:flex-row"><p>Moonlay Task Management</p><p>AI Assistant · Riwayat tersimpan di PostgreSQL</p></footer>
        </div>
      </main>
    </div>
  );
}
