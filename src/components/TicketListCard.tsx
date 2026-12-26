"use client";

import { useState } from "react";
import { calculateSlaDeadline, formatOverdueLabel } from "./ticket-sla";
import type { TicketPriority, TicketStatus } from "../types/ticket";

export interface TicketView {
  id: string;
  title: string;
  description: string;
  type: "INC" | "REQ";
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: "Aberto",
  IN_PROGRESS: "Em atendimento",
  WAITING_FOR_EMPLOYEE: "Aguardando você",
  RESOLVED: "Resolvido",
  CLOSED: "Fechado",
};

const STATUS_COLORS: Record<TicketStatus, string> = {
  OPEN: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  WAITING_FOR_EMPLOYEE: "bg-amber-50 text-amber-700",
  RESOLVED: "bg-emerald-50 text-emerald-700",
  CLOSED: "bg-slate-100 text-slate-500",
};

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: "Baixa",
  MEDIUM: "Média",
  HIGH: "Alta",
  CRITICAL: "Crítica",
};

const CATEGORY_LABELS: Record<string, string> = {
  ACCESS: "Acesso",
  NETWORK_VPN: "Rede e VPN",
  HARDWARE: "Hardware",
  SOFTWARE: "Software",
  EMAIL: "E-mail",
  OTHER: "Outros",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(value));
}

interface TicketListCardProps {
  tickets: TicketView[];
  onTalkToAnalyst: () => void;
  onAddInformation: (ticket: TicketView) => void;
  onDismiss: () => void;
}

export function TicketListCard({
  tickets,
  onTalkToAnalyst,
  onAddInformation,
  onDismiss,
}: TicketListCardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    tickets.length === 1 ? tickets[0].id : null,
  );

  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  if (tickets.length === 0) {
    return (
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
        Você ainda não tem chamados abertos.
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-semibold text-slate-700">
        Seus chamados ({tickets.length})
      </p>

      <ul className="space-y-2">
        {tickets.map((ticket) => {
          const isSelected = ticket.id === selectedId;
          return (
            <li key={ticket.id}>
              <button
                type="button"
                onClick={() => setSelectedId(isSelected ? null : ticket.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                  isSelected
                    ? "border-blue-300 bg-blue-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                    isSelected ? "border-blue-600" : "border-slate-300"
                  }`}
                >
                  {isSelected && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800">
                    {ticket.title}
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                    <span className={`rounded-full px-1.5 py-0.5 font-medium ${STATUS_COLORS[ticket.status]}`}>
                      {STATUS_LABELS[ticket.status]}
                    </span>
                    <span>{formatDate(ticket.createdAt)}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {selected && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">
            {selected.title}
          </p>
          <p className="mt-1 text-xs text-slate-600">{selected.description}</p>
          <div className="mt-3 grid gap-2 text-[11px] sm:grid-cols-3">
            <div>
              <p className="text-slate-400">Categoria</p>
              <p className="font-medium text-slate-700">
                {CATEGORY_LABELS[selected.category] ?? selected.category}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Prioridade</p>
              <p className="font-medium text-slate-700">
                {PRIORITY_LABELS[selected.priority] ?? selected.priority}
              </p>
            </div>
            <div>
              <p className="text-slate-400">SLA</p>
              {(() => {
                const deadline = calculateSlaDeadline(
                  selected.priority,
                  new Date(selected.createdAt),
                );
                const { overdue, label } = formatOverdueLabel(deadline);
                return (
                  <p
                    className={`font-medium ${
                      overdue ? "text-red-600" : "text-slate-700"
                    }`}
                  >
                    {label}
                  </p>
                );
              })()}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onTalkToAnalyst}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Falar com um analista
            </button>
            <button
              type="button"
              onClick={() => onAddInformation(selected)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Adicionar informação
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Não, obrigado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}