"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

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

interface Message {
  id: string;
  conversationId: string;
  senderType: "EMPLOYEE" | "AGENT" | "ANALYST";
  content: string;
  createdAt: string;
  processingStatus?: string;
}

interface Trace {
  intent: string;
  understanding: string;
  confidence: number;
  justification: string;
  outcome: string;
}

interface TicketDraft {
  title: string;
  description: string;
  type: "INC" | "REQ";
  category: string;
  priority: string;
  affectedScope: "SELF" | "TEAM" | "COMPANY";
}

interface AgentProcessing {
  status: "PROCESSED" | "SKIPPED" | "FAILED" | "NOT_FOUND";
  action?: string;
  reason?: string;
  trace?: Trace;
  draft?: TicketDraft;
}

interface TicketData {
  id: string;
  title: string;
  status: string;
}

interface ApiResponse {
  message?: string;
  error?: string;
  employee?: Employee;
  data?: unknown;
  details?: { field: string; message: string }[];
  agentProcessing?: AgentProcessing;
  trace?: Trace | null;
  draft?: TicketDraft | null;
  conversation?: Conversation;
  messages?: Message[];
}

const MAX_MESSAGES_PER_SESSION = 31;

const OUTCOME_LABELS: Record<string, string> = {
  CLARIFICATION_REQUESTED: "pediu esclarecimento",
  OUT_OF_SCOPE_REDIRECTED: "fora do escopo de TI",
  KNOWLEDGE_ARTICLE_FOUND: "consultou a central de ajuda",
  KNOWLEDGE_CLARIFICATION_REQUIRED: "precisa de mais contexto",
  KNOWLEDGE_ARTICLE_NOT_APPLICABLE: "artigo não se aplica",
  KNOWLEDGE_ARTICLE_NOT_FOUND: "não encontrou artigo",
  TICKETS_LISTED: "consultou seus chamados",
  TICKET_DRAFTED: "montou um rascunho",
  TICKET_UPDATE_DRAFTED: "montou um rascunho de atualização",
  TRANSFERRED_TO_ANALYST: "transferiu para um analista",
};

const INTENT_LABELS: Record<string, string> = {
  KNOWLEDGE_QUERY: "dúvida de TI",
  LIST_TICKETS: "consultar chamados",
  CREATE_TICKET: "abrir chamado",
  UPDATE_TICKET: "atualizar chamado",
  HUMAN_HANDOFF: "pedido de atendimento humano",
  OUT_OF_SCOPE: "assunto fora de TI",
  UNKNOWN: "intenção não identificada",
};

const CATEGORY_LABELS: Record<string, string> = {
  ACCESS: "Acesso",
  NETWORK_VPN: "Rede e VPN",
  HARDWARE: "Hardware",
  SOFTWARE: "Software",
  EMAIL: "E-mail",
  OTHER: "Outros",
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: "Baixa",
  MEDIUM: "Média",
  HIGH: "Alta",
  CRITICAL: "Crítica",
};

const AFFECTED_SCOPE_LABELS: Record<string, string> = {
  SELF: "Somente você",
  TEAM: "Minha equipe",
  COMPANY: "Toda a empresa",
};

function formatTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeStyle: "short",
  }).format(new Date(value));
}

function extractMessages(payload: unknown): Message[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }
  const root = payload as Record<string, unknown>;
  if (Array.isArray(root.messages)) {
    return root.messages as Message[];
  }
  if (root.data && typeof root.data === "object") {
    const data = root.data as Record<string, unknown>;
    if (Array.isArray(data.messages)) {
      return data.messages as Message[];
    }
  }
  return [];
}

export default function Home() {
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
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastAgentProcessing, setLastAgentProcessing] =
    useState<AgentProcessing | null>(null);
  const [isConfirmingTicket, setIsConfirmingTicket] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
        if (isMounted) {
          setIsCheckingSession(false);
        }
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
      return;
    }
    async function loadMessages() {
      try {
        const response = await fetch(
          `/api/conversations/${activeConversationId}`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const payload = (await response.json()) as unknown;
        setMessages(extractMessages(payload));
      } catch {
        // silencioso
      }
    }
    void loadMessages();
  }, [activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, lastAgentProcessing]);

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
      setMessages([]);
      setLastAgentProcessing(null);
      setTicketFeedback(null);
    } catch {
      setErrorMessage("Não foi possível conectar ao servidor para sair.");
    } finally {
      setIsLoading(false);
    }
  }

  async function ensureConversation(): Promise<string | null> {
    if (activeConversationId) {
      return activeConversationId;
    }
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
      const optimisticMessage: Message = {
        id: `optimistic-${Date.now()}`,
        conversationId,
        senderType: "EMPLOYEE",
        content,
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, optimisticMessage]);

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

      const reloadResponse = await fetch(
        `/api/conversations/${conversationId}`,
        { cache: "no-store" },
      );
      if (reloadResponse.ok) {
        const reloadPayload = (await reloadResponse.json()) as unknown;
        setMessages(extractMessages(reloadPayload));
      }
      if (data.agentProcessing) {
        setLastAgentProcessing(data.agentProcessing);
      }
      if (data.draft) {
        setTicketFeedback(null);
      }
    } catch {
      setChatError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSendMessage();
    }
  }

  async function handleConfirmTicket() {
    const draft = lastAgentProcessing?.draft;
    if (!draft || !employee || isConfirmingTicket) return;
    setIsConfirmingTicket(true);
    setTicketFeedback(null);
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          type: draft.type,
          category: draft.category,
          priority: draft.priority,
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
            (data.message ??
              "Já existe um chamado ativo para este problema.") +
            (existing?.id ? ` (${existing.id})` : ""),
        });
        return;
      }

      if (!response.ok) {
        setTicketFeedback({
          type: "error",
          text:
            data.error ??
            data.message ??
            "Não foi possível criar o chamado.",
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
    setLastAgentProcessing((current) =>
      current ? { ...current, draft: undefined } : current,
    );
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
    const draft = lastAgentProcessing?.draft;

    return (
      <div className="flex h-screen bg-slate-100 font-sans text-slate-900">
        {/* Sidebar */}
        <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white md:flex">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              N
            </div>
            <div>
              <p className="text-sm font-semibold">Nexo Assist</p>
              <p className="text-[11px] text-slate-500">Service desk de TI</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 p-3">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-left text-sm font-medium text-blue-700"
            >
              <span className="text-base">💬</span>
              Atendimento
            </button>
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
            >
              <span className="text-base">👤</span>
              Meu perfil
            </button>
          </nav>

          <div className="border-t border-slate-100 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                {employee.name
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{employee.name}</p>
                <p className="truncate text-[11px] text-slate-500">
                  {employee.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoading}
              className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              {isLoading ? "Saindo..." : "Sair"}
            </button>
          </div>
        </aside>

        {/* Main Chat */}
        <main className="flex flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Service desk de TI</span>
              <span>›</span>
              <span className="font-medium text-slate-800">Atendimento</span>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Assistente online
            </div>
          </header>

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

              {messages.map((message) => {
                const isEmployee = message.senderType === "EMPLOYEE";
                const isAgent = message.senderType === "AGENT";
                return (
                  <div
                    key={message.id}
                    className={`flex w-full ${
                      isEmployee ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`flex max-w-[80%] flex-col gap-1 ${
                        isEmployee ? "items-end" : "items-start"
                      }`}
                    >
                      {isAgent && (
                        <span className="text-[11px] font-medium text-slate-700">
                          Nexo Assist
                        </span>
                      )}
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isEmployee
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200 bg-white text-slate-800"
                        }`}
                      >
                        {message.content}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {formatTime(message.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}

              {draft && (
                <div className="flex w-full justify-start">
                  <div className="w-full max-w-xl rounded-2xl border border-blue-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-blue-700">
                        Novo chamado · Rascunho
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          ticketFeedback?.type === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {ticketFeedback?.type === "success"
                          ? "Chamado criado"
                          : "Aguardando confirmação"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-800">
                      {draft.title}
                    </h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                      {draft.description}
                    </p>
                    <div className="mt-4 grid gap-2 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-slate-400">Categoria</p>
                        <p className="font-medium text-slate-700">
                          {CATEGORY_LABELS[draft.category] ?? draft.category}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Prioridade</p>
                        <p className="font-medium text-slate-700">
                          {PRIORITY_LABELS[draft.priority] ?? draft.priority}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Afetados</p>
                        <p className="font-medium text-slate-700">
                          {AFFECTED_SCOPE_LABELS[draft.affectedScope] ??
                            draft.affectedScope}
                        </p>
                      </div>
                    </div>
                    {ticketFeedback && (
                      <p
                        className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                          ticketFeedback.type === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {ticketFeedback.text}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleConfirmTicket()}
                        disabled={
                          isConfirmingTicket ||
                          ticketFeedback?.type === "success"
                        }
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        {isConfirmingTicket ? "Confirmando..." : "Confirmar"}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelDraft}
                        disabled={isConfirmingTicket}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {lastAgentProcessing?.status === "PROCESSED" &&
                lastAgentProcessing.trace && (
                  <div className="flex w-full justify-start">
                    <div className="max-w-[80%] rounded-xl border border-slate-200 bg-white p-3 text-[11px] text-slate-600">
                      <p className="mb-2 font-semibold text-slate-700">
                        Decisão do agente
                      </p>
                      <div className="grid gap-1 sm:grid-cols-2">
                        <span>
                          <strong>Intenção:</strong>{" "}
                          {INTENT_LABELS[lastAgentProcessing.trace.intent] ??
                            lastAgentProcessing.trace.intent}
                        </span>
                        <span>
                          <strong>Confiança:</strong>{" "}
                          {Math.round(
                            lastAgentProcessing.trace.confidence * 100,
                          )}
                          %
                        </span>
                        <span>
                          <strong>Resultado:</strong>{" "}
                          {OUTCOME_LABELS[lastAgentProcessing.trace.outcome] ??
                            lastAgentProcessing.trace.outcome}
                        </span>
                        <span>
                          <strong>Ação:</strong>{" "}
                          {lastAgentProcessing.action ??
                            lastAgentProcessing.trace.outcome}
                        </span>
                      </div>
                      <p className="mt-2 text-slate-500">
                        {lastAgentProcessing.trace.understanding}
                      </p>
                      <p className="mt-1 text-slate-400">
                        {lastAgentProcessing.trace.justification}
                      </p>
                    </div>
                  </div>
                )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-8">
            <div className="mx-auto max-w-3xl">
              {chatError && (
                <div
                  role="alert"
                  className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {chatError}
                </div>
              )}

              <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending || remaining <= 0}
                  rows={1}
                  placeholder={
                    remaining <= 0
                      ? "Limite de mensagens desta sessão atingido."
                      : "Escreva para o Nexo..."
                  }
                  className="max-h-32 min-h-[24px] flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-slate-400 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => void handleSendMessage()}
                  disabled={isSending || !inputValue.trim() || remaining <= 0}
                  className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSending ? "Enviando..." : "↑ Enviar"}
                </button>
              </div>

              <p className="mt-2 text-right text-[10px] text-slate-400">
                {messagesUsed}/{MAX_MESSAGES_PER_SESSION} mensagens nesta sessão
              </p>
            </div>
          </div>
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