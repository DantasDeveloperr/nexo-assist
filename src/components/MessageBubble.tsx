"use client";

import { TicketDraftCard, type TicketDraft } from "./TicketDraftCard";
import { TicketListCard, type TicketView } from "./TicketListCard";

export interface AgentTrace {
  intent: string;
  understanding: string;
  action: string;
  confidence: number | null;
  justification: string;
  outcome: string;
  draftJson?: string | null;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderType: "EMPLOYEE" | "AGENT" | "ANALYST";
  content: string;
  createdAt: string;
  senderName?: string | null;
  agentDecisions?: AgentTrace[];
}

const OUTCOME_LABELS: Record<string, string> = {
  CLARIFICATION_REQUESTED: "pediu esclarecimento",
  OUT_OF_SCOPE_REDIRECTED: "fora do escopo de TI",
  KNOWLEDGE_ARTICLE_FOUND: "consultou a central de ajuda",
  KNOWLEDGE_CLARIFICATION_REQUIRED: "precisa de mais contexto",
  KNOWLEDGE_ARTICLE_NOT_APPLICABLE: "artigo não se aplica",
  KNOWLEDGE_ARTICLE_NOT_FOUND: "não encontrou artigo",
  TICKETS_LISTED: "consultou seus chamados",
  TICKET_DRAFTED: "montou um rascunho de chamado",
  TICKET_UPDATE_DRAFTED: "montou um rascunho de atualização",
  TRANSFERRED_TO_ANALYST: "transferiu para um analista",
};

function formatTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeStyle: "short" }).format(new Date(value));
}

interface MessageBubbleProps {
  message: MessageView;
  isConfirmingTicket: boolean;
  ticketFeedback: { type: "success" | "error"; text: string } | null;
  onConfirmDraft: (draft: TicketDraft) => void;
  onCancelDraft: () => void;
  tickets: TicketView[];
  onTalkToAnalyst: () => void;
  onAddInformation: (ticket: TicketView) => void;
  onDismissTickets: () => void;
}

export function MessageBubble({
  message,
  isConfirmingTicket,
  ticketFeedback,
  onConfirmDraft,
  onCancelDraft,
  tickets,
  onTalkToAnalyst,
  onAddInformation,
  onDismissTickets,
}: MessageBubbleProps) {
  const isEmployee = message.senderType === "EMPLOYEE";
  const isAgent = message.senderType === "AGENT";
  const isAnalyst = message.senderType === "ANALYST";

  const decisionWithDraft =
    isAgent && message.agentDecisions
      ? message.agentDecisions.find((d) => d.draftJson)
      : undefined;

  const decisionListingTickets =
    isAgent && message.agentDecisions
      ? message.agentDecisions.find((d) => d.outcome === "TICKETS_LISTED")
      : undefined;

  let draft: TicketDraft | null = null;
  if (decisionWithDraft?.draftJson) {
    try {
      draft = JSON.parse(decisionWithDraft.draftJson) as TicketDraft;
    } catch {
      draft = null;
    }
  }

  return (
    <div className={`flex w-full ${isEmployee ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[80%] flex-col gap-1 ${isEmployee ? "items-end" : "items-start"}`}>
        {isAgent && message.agentDecisions && message.agentDecisions.length > 0 && (
          <ul className="mb-1 space-y-0.5">
            {message.agentDecisions.map((decision, index) => (
              <li key={index} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-100 text-[9px] font-bold text-emerald-700">
                  ✓
                </span>
                <span>{OUTCOME_LABELS[decision.outcome] ?? decision.outcome}</span>
              </li>
            ))}
          </ul>
        )}

        {isAgent && (
          <span className="text-[11px] font-medium text-slate-700">
            Nexo Assist{" "}
            <span className="rounded bg-slate-100 px-1 text-[9px] font-semibold text-slate-500">IA</span>
          </span>
        )}
        {isAnalyst && (
          <span className="text-[11px] font-medium text-emerald-700">
            {message.senderName ?? "Analista"}{" "}
            <span className="rounded bg-emerald-50 px-1 text-[9px] font-semibold text-emerald-600">Suporte N2</span>
          </span>
        )}

        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isEmployee
              ? "bg-slate-900 text-white"
              : isAnalyst
                ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border border-slate-200 bg-white text-slate-800"
          }`}
        >
          {message.content}
        </div>

        {draft && (
          <TicketDraftCard
            draft={draft}
            isConfirming={isConfirmingTicket}
            feedback={ticketFeedback}
            onConfirm={onConfirmDraft}
            onCancel={onCancelDraft}
          />
        )}

        {decisionListingTickets && (
          <TicketListCard
            tickets={tickets}
            onTalkToAnalyst={onTalkToAnalyst}
            onAddInformation={onAddInformation}
            onDismiss={onDismissTickets}
          />
        )}

        <span className="text-[10px] text-slate-400">{formatTime(message.createdAt)}</span>
      </div>
    </div>
  );
}