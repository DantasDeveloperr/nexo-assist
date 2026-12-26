"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Sidebar } from "../components/Sidebar";
import { ChatHeader } from "../components/ChatHeader";
import { MessageBubble, type MessageView } from "../components/MessageBubble";
import type { TicketDraft } from "../components/TicketDraftCard";
import { Composer } from "../components/Composer";

interface Employee {
  id: string;
  name: string;
  email: string;
}

interface Conversation {
  id: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  title?: string | null;
}

interface AgentProcessing {
  status: "PROCESSED" | "SKIPPED" | "FAILED" | "NOT_FOUND";
  action?: string;
  reason?: string;
  draft?: TicketDraft;
}

interface TicketData {
  id: string;
  title: string;
  status: string;
}

interface ConversationDetail {
  id: string;
  status: string;
  waitingForEmployee: boolean;
  assignedAnalyst?: { id: string; name: string } | null;
  messages?: MessageView[];
}

interface ApiResponse {
  message?: string;
  error?: string;
  employee?: Employee;
  data?: unknown;
  details?: { field: string; message: string }[];
  agentProcessing?: AgentProcessing;
  draft?: TicketDraft | null;
  conversation?: Conversation;
  messages?: MessageView[];
}

const MAX_MESSAGES_PER_SESSION = 31;

export default function Home() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [conversationStatus, setConversationStatus] = useState<string>("ACTIVE");
  const [assignedAnalyst, setAssignedAnalyst] = useState<{ id: string; name: string } | null>(null);
  const [messages, setMessages] = useState<MessageView[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [isConfirmingTicket, setIsConfirmingTicket] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!response.ok) {
          if (response.status !== 401) {
            throw new Error("Não foi possível verificar a sessão.");
          }
          return;
        }
        const data = (await response.json()) as ApiResponse;
        if (isMounted && data.employee) {
          setEmployee(data.employee);
        }
      } catch {
        if (isMounted) {
          setErrorMessage(
            "Não foi possível verificar sua sessão. Atualize a página e tente novamente.",
          );
        }
      } finally {
        if (isMounted) setIsCheckingSession(false);
      }
    }
    void checkSession();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!employee) {
      setConversations([]);
      setActiveConversationId(null);
      setMessages([]);
      return;
    }
    async function loadConversations() {
      try {
        const response = await fetch("/api/conversations", {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as ApiResponse;
        const list = Array.isArray(data.data)
          ? (data.data as Conversation[])
          : [];
        setConversations(list);
        if (list.length > 0 && !activeConversationId) {
          setActiveConversationId(list[0].id);
        }
      } catch {
        // silencioso
      }
    }
    void loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employee]);

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      setConversationStatus("ACTIVE");
      setAssignedAnalyst(null);
      return;
    }
    async function loadMessages() {
      try {
        const response = await fetch(
          `/api/conversations/${activeConversationId}`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const payload = (await response.json()) as {
          data?: ConversationDetail;
        };
        const detail = payload.data;
        if (detail) {
          setMessages(detail.messages ?? []);
          setConversationStatus(detail.status ?? "ACTIVE");
          setAssignedAnalyst(detail.assignedAnalyst ?? null);
        }
      } catch {
        // silencioso
      }
    }
    void loadMessages();
  }, [activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await response.json()) as ApiResponse;
      if (!response.ok) {
        setErrorMessage(data.error ?? "Não foi possível realizar o login.");
        return;
      }
      if (!data.employee) {
        setErrorMessage("O servidor não retornou os dados do funcionário.");
        return;
      }
      setEmployee(data.employee);
      setPassword("");
      setErrorMessage("");
    } catch {
      setErrorMessage("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleLogout() {
    setErrorMessage("");
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setErrorMessage("Não foi possível encerrar a sessão.");
        return;
      }
      setEmployee(null);
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setConversations([]);
      setActiveConversationId(null);
      setConversationStatus("ACTIVE");
      setAssignedAnalyst(null);
      setMessages([]);
      setTicketFeedback(null);
    } catch {
      setErrorMessage("Não foi possível conectar ao servidor para sair.");
    } finally {
      setIsLoading(false);
    }
  }

  async function ensureConversation(): Promise<string | null> {
    if (activeConversationId) return activeConversationId;
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await response.json()) as ApiResponse;
      if (!response.ok) {
        setChatError(data.error ?? "Não foi possível iniciar a conversa.");
        return null;
      }
      const created = data.conversation ?? (data.data as Conversation);
      if (created && created.id) {
        setConversations((current) => [created, ...current]);
        setActiveConversationId(created.id);
        return created.id;
      }
      setChatError("A conversa foi criada, mas o ID não foi retornado.");
      return null;
    } catch {
      setChatError("Não foi possível iniciar a conversa.");
      return null;
    }
  }

  async function handleSendMessage() {
    const content = inputValue.trim();
    if (!content || isSending) return;
    setChatError("");
    setIsSending(true);
    setInputValue("");
    try {
      const conversationId = await ensureConversation();
      if (!conversationId) {
        setInputValue(content);
        return;
      }
      const optimistic: MessageView = {
        id: `optimistic-${Date.now()}`,
        conversationId,
        senderType: "EMPLOYEE",
        content,
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, optimistic]);

      const response = await fetch(
        `/api/conversations/${conversationId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        },
      );
      const data = (await response.json()) as ApiResponse;

      if (response.status === 401) {
        setEmployee(null);
        setChatError("Sua sessão expirou. Entre novamente.");
        return;
      }
      if (!response.ok) {
        setChatError(data.error ?? "Não foi possível enviar a mensagem.");
        return;
      }

      const reload = await fetch(`/api/conversations/${conversationId}`, {
        cache: "no-store",
      });
      if (reload.ok) {
        const payload = (await reload.json()) as {
          data?: ConversationDetail;
        };
        const detail = payload.data;
        if (detail) {
          setMessages(detail.messages ?? []);
          setConversationStatus(detail.status ?? "ACTIVE");
          setAssignedAnalyst(detail.assignedAnalyst ?? null);
        }
      }
    } catch {
      setChatError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSending(false);
    }
  }

  async function handleConfirmTicket(editedDraft: TicketDraft) {
    if (!employee || isConfirmingTicket) return;
    setIsConfirmingTicket(true);
    setTicketFeedback(null);
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editedDraft.title,
          description: editedDraft.description,
          type: editedDraft.type,
          category: editedDraft.category,
          priority: editedDraft.priority,
          affectedEmployeeId: employee.id,
        }),
      });
      const data = (await response.json()) as ApiResponse;

      if (response.status === 401) {
        setEmployee(null);
        setTicketFeedback({
          type: "error",
          text: "Sua sessão expirou. Entre novamente.",
        });
        return;
      }

      if (response.status === 409) {
        const existing = data.data as TicketData | undefined;
        setTicketFeedback({
          type: "error",
          text:
            (data.message ?? "Já existe um chamado ativo para este problema.") +
            (existing?.id ? ` (${existing.id})` : ""),
        });
        return;
      }

      if (!response.ok) {
        setTicketFeedback({
          type: "error",
          text:
            data.error ?? data.message ?? "Não foi possível criar o chamado.",
        });
        return;
      }

      const created = data.data as TicketData | undefined;
      setTicketFeedback({
        type: "success",
        text:
          (data.message ?? "Chamado criado com sucesso.") +
          (created?.id ? ` (${created.id})` : ""),
      });
    } catch {
      setTicketFeedback({
        type: "error",
        text: "Não foi possível conectar ao servidor. Tente novamente.",
      });
    } finally {
      setIsConfirmingTicket(false);
    }
  }

  function handleCancelDraft() {
    setTicketFeedback(null);
  }

  if (isCheckingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center" role="status">
          <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-slate-600">
            Verificando sua sessão...
          </p>
        </div>
      </main>
    );
  }

  if (employee) {
    const messagesUsed = messages.length;
    const remaining = MAX_MESSAGES_PER_SESSION - messagesUsed;
    const isWaitingForAnalyst = conversationStatus === "WAITING_FOR_ANALYST";

    return (
      <div className="flex h-screen bg-slate-100 font-sans text-slate-900">
        <Sidebar
          employee={employee}
          isLoading={isLoading}
          onLogout={() => void handleLogout()}
          onNavigateProfile={() => router.push("/perfil")}
        />

        <main className="flex flex-1 flex-col">
          <ChatHeader
            messagesUsed={messagesUsed}
            maxMessages={MAX_MESSAGES_PER_SESSION}
          />

          {isWaitingForAnalyst && (
            <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs font-medium text-amber-800">
              <span>
                Aguardando atendente
                {assignedAnalyst ? ` · ${assignedAnalyst.name} assumiu` : ""}
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold">
                Sua conversa foi transferida para um analista
              </span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="flex w-full flex-col gap-4">
              {messages.length === 0 && (
                <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    Olá, {employee.name.split(" ")[0]}! 👋
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Descreva o que está acontecendo com suas palavras. Posso
                    consultar seus chamados, buscar na central de ajuda ou abrir
                    um novo chamado.
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isConfirmingTicket={isConfirmingTicket}
                  ticketFeedback={ticketFeedback}
                  onConfirmDraft={(edited) => void handleConfirmTicket(edited)}
                  onCancelDraft={handleCancelDraft}
                />
              ))}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {isWaitingForAnalyst ? (
            <div className="border-t border-slate-200 bg-white px-4 py-4 sm:px-8">
              <div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                A IA foi pausada enquanto sua conversa aguarda um analista.
                Você poderá voltar a enviar mensagens quando for atendido.
              </div>
            </div>
          ) : (
            <Composer
              value={inputValue}
              onChange={setInputValue}
              onSend={() => void handleSendMessage()}
              isSending={isSending}
              remaining={remaining}
              error={chatError}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 font-sans text-slate-900">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/70 md:min-h-[600px] md:grid-cols-2">
        <section className="flex flex-col justify-between bg-slate-950 p-8 text-white sm:p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500 text-xl font-bold">
              N
            </div>
            <div>
              <p className="text-lg font-semibold">Nexo Assist</p>
              <p className="text-xs text-slate-400">Service desk de TI da Nexo</p>
            </div>
          </div>

          <div className="my-12">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs font-medium text-blue-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Atendimento e suporte
            </div>
            <h1 className="max-w-md text-3xl font-semibold leading-tight sm:text-4xl">
              Seu problema de TI, resolvido em uma conversa.
            </h1>
            <p className="mt-5 text-sm leading-7 text-slate-300 sm:text-base">
              Descreva o que está acontecendo. O assistente consulta seus
              chamados, busca na central de ajuda e chama um analista quando
              precisa.
            </p>
          </div>

          <p className="text-xs text-slate-500">
            © 2026 Nexo · Service desk de TI
          </p>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <p className="text-sm font-medium text-blue-600">Entrar</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                Bem-vindo de volta
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Use seu e-mail corporativo e a senha da rede Nexo.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  E-mail corporativo
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="voce@nexo.com.br"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  maxLength={254}
                  disabled={isLoading}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Senha
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    maxLength={128}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-20 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Ocultar senha" : "Mostrar senha"
                    }
                    className="absolute inset-y-0 right-3 my-auto rounded-md px-2 text-xs font-medium text-slate-500 hover:text-blue-600"
                  >
                    {showPassword ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? "Entrando..." : "Entrar no sistema →"}
              </button>
            </form>

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              Acesso destinado a funcionários autorizados. Em caso de
              dificuldade, procure o suporte de TI.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}