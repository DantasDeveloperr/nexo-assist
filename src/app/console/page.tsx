"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  ConversationList,
  type AnalystConversation,
} from "../../components/console/ConversationList";
import { EmployeePanel } from "../../components/console/EmployeePanel";
import { MessageBubble, type MessageView } from "../../components/MessageBubble";

interface ConversationDetail {
  id: string;
  status: string;
  waitingForEmployee: boolean;
  assignedAnalystId: string | null;
  employee: { id: string; name: string; email: string };
  assignedAnalyst: { id: string; name: string } | null;
  messages?: MessageView[];
}

export default function ConsolePage() {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("WAITING_FOR_ANALYST");
  const [conversations, setConversations] = useState<AnalystConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<MessageView[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const endRef = useRef<HTMLDivElement | null>(null);

  async function loadConversations(currentFilter: string) {
    try {
      const response = await fetch(
        `/api/analyst/conversations?filter=${currentFilter}`,
        { cache: "no-store" },
      );
      if (response.status === 403) {
        router.push("/");
        return;
      }
      if (!response.ok) return;
      const data = (await response.json()) as { data?: AnalystConversation[] };
      const list = data.data ?? [];
      setConversations(list);
      if (
        list.length > 0 &&
        (!selectedId || !list.some((c) => c.id === selectedId))
      ) {
        setSelectedId(list[0].id);
      }
    } catch {
      // silencioso
    }
  }

  useEffect(() => {
    void loadConversations(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setMessages([]);
      return;
    }
    async function loadDetail() {
      try {
        const response = await fetch(`/api/conversations/${selectedId}`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const payload = (await response.json()) as {
          data?: ConversationDetail;
        };
        if (payload.data) {
          setDetail(payload.data);
          setMessages(payload.data.messages ?? []);
        }
      } catch {
        // silencioso
      }
    }
    void loadDetail();
  }, [selectedId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function reloadDetail(conversationId: string) {
    try {
      const reload = await fetch(`/api/conversations/${conversationId}`, {
        cache: "no-store",
      });
      if (reload.ok) {
        const payload = (await reload.json()) as {
          data?: ConversationDetail;
        };
        if (payload.data) {
          setDetail(payload.data);
          setMessages(payload.data.messages ?? []);
        }
      }
    } catch {
      // silencioso
    }
  }

  async function handleAssign() {
    if (!selectedId) return;
    setError("");
    try {
      const response = await fetch(`/api/conversations/${selectedId}/assign`, {
        method: "POST",
      });
      if (!response.ok) {
        setError("Não foi possível assumir a conversa.");
        return;
      }
      await loadConversations(filter);
      await reloadDetail(selectedId);
    } catch {
      setError("Não foi possível conectar ao servidor.");
    }
  }

  async function handleRelease() {
    if (!selectedId) return;
    setError("");
    try {
      const response = await fetch(`/api/conversations/${selectedId}/release`, {
        method: "POST",
      });
      if (!response.ok) {
        setError("Não foi possível devolver a conversa ao agent.");
        return;
      }
      await loadConversations(filter);
      await reloadDetail(selectedId);
    } catch {
      setError("Não foi possível conectar ao servidor.");
    }
  }

  async function handleClose() {
    if (!selectedId) return;
    setError("");
    try {
      const response = await fetch(`/api/conversations/${selectedId}/close`, {
        method: "POST",
      });
      if (!response.ok) {
        setError("Não foi possível encerrar o atendimento.");
        return;
      }
      await loadConversations(filter);
      await reloadDetail(selectedId);
    } catch {
      setError("Não foi possível conectar ao servidor.");
    }
  }

  async function handleSend() {
    const content = inputValue.trim();
    if (!content || isSending || !selectedId) return;
    setInputValue("");
    setIsSending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/conversations/${selectedId}/analyst-messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        },
      );
      if (!response.ok) {
        setError("Não foi possível enviar a mensagem.");
        return;
      }
      await reloadDetail(selectedId);
    } catch {
      setError("Não foi possível conectar ao servidor.");
    } finally {
      setIsSending(false);
    }
  }

  const isInProgress = detail?.status === "IN_PROGRESS";
  const isWaiting = detail?.status === "WAITING_FOR_ANALYST";
  const isClosed = detail?.status === "CLOSED";

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-900">
      <div className="w-72">
        <ConversationList
          conversations={conversations}
          selectedId={selectedId}
          filter={filter}
          onSelect={setSelectedId}
          onChangeFilter={setFilter}
        />
      </div>

      <main className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
          <p className="text-sm font-medium text-slate-800">
            Console do analista
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/perfil")}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              Meu perfil
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              ← Voltar ao chat
            </button>
          </div>
        </header>

        {detail && (
          <div className="border-b border-slate-200 bg-white px-5 py-2 text-xs">
            <span className="font-medium text-slate-700">
              {detail.employee.name}
            </span>{" "}
            · {detail.status}
            {detail.assignedAnalyst ? ` · ${detail.assignedAnalyst.name}` : ""}
          </div>
        )}

        {isWaiting && (
          <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs font-medium text-amber-800">
            <span>Aguardando atendente</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleAssign()}
                className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Assumir atendimento
              </button>
            </div>
          </div>
        )}

        {isInProgress && (
          <div className="flex items-center justify-between border-b border-blue-200 bg-blue-50 px-5 py-2 text-xs font-medium text-blue-800">
            <span>Em atendimento</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleRelease()}
                className="rounded-lg border border-blue-300 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
              >
                Devolver ao agent
              </button>
              <button
                type="button"
                onClick={() => void handleClose()}
                className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
              >
                Encerrar atendimento
              </button>
            </div>
          </div>
        )}

        {isClosed && (
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-2 text-xs font-medium text-slate-600">
            Conversa encerrada.
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="flex w-full flex-col gap-3">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isConfirmingTicket={false}
                ticketFeedback={null}
                onConfirmDraft={() => {}}
                onCancelDraft={() => {}}
                tickets={[]}
                onTalkToAnalyst={() => {}}
                onAddInformation={() => {}}
                onDismissTickets={() => {}}
              />
            ))}
            <div ref={endRef} />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="border-t border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        {!isClosed && (
          <div className="border-t border-slate-200 bg-white px-4 py-3">
            <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
              <textarea
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                disabled={isSending || !detail || !isInProgress}
                rows={1}
                placeholder={
                  !detail
                    ? "Selecione uma conversa..."
                    : !isInProgress
                      ? "Assuma o atendimento para responder."
                      : "Escreva como analista..."
                }
                className="max-h-32 min-h-[24px] flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-slate-400 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={
                  isSending ||
                  !inputValue.trim() ||
                  !detail ||
                  !isInProgress
                }
                className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSending ? "Enviando..." : "↑ Enviar"}
              </button>
            </div>
          </div>
        )}
      </main>

      <EmployeePanel
        employee={detail?.employee ?? null}
        status={detail?.status ?? ""}
        assignedAnalystName={detail?.assignedAnalyst?.name ?? null}
      />
    </div>
  );
}