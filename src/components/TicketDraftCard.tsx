"use client";

import { useState } from "react";

export interface TicketDraft {
  title: string;
  description: string;
  type: "INC" | "REQ";
  category: string;
  priority: string;
  affectedScope: "SELF" | "TEAM" | "COMPANY";
}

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

interface TicketDraftCardProps {
  draft: TicketDraft;
  isConfirming: boolean;
  feedback: { type: "success" | "error"; text: string } | null;
  onConfirm: (editedDraft: TicketDraft) => void;
  onCancel: () => void;
}

export function TicketDraftCard({
  draft,
  isConfirming,
  feedback,
  onConfirm,
  onCancel,
}: TicketDraftCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [edited, setEdited] = useState<TicketDraft>(draft);

  const isSuccess = feedback?.type === "success";

  function handleSaveEdit() {
    onConfirm(edited);
    setIsEditing(false);
  }

  function handleCancelEdit() {
    setEdited(draft);
    setIsEditing(false);
  }

  return (
    <div className="flex w-full justify-start">
      <div className="w-full max-w-xl rounded-2xl border border-blue-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-blue-700">
            Novo chamado · Rascunho
          </p>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              isSuccess
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {isSuccess ? "Chamado criado" : "Aguardando confirmação"}
          </span>
        </div>

        {isEditing ? (
          <div className="mt-3 space-y-2">
            <input
              type="text"
              value={edited.title}
              onChange={(e) =>
                setEdited({ ...edited, title: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
              placeholder="Título"
            />
            <textarea
              value={edited.description}
              onChange={(e) =>
                setEdited({ ...edited, description: e.target.value })
              }
              rows={3}
              className="w-full resize-none rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
              placeholder="Descrição"
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <select
                value={edited.category}
                onChange={(e) =>
                  setEdited({ ...edited, category: e.target.value })
                }
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-blue-500"
              >
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={edited.priority}
                onChange={(e) =>
                  setEdited({ ...edited, priority: e.target.value })
                }
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-blue-500"
              >
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={edited.affectedScope}
                onChange={(e) =>
                  setEdited({
                    ...edited,
                    affectedScope: e.target.value as TicketDraft["affectedScope"],
                  })
                }
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-blue-500"
              >
                {Object.entries(AFFECTED_SCOPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <>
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
          </>
        )}

        {feedback && (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.text}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Salvar e confirmar
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancelar edição
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onConfirm(draft)}
                disabled={isConfirming || isSuccess}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {isConfirming ? "Confirmando..." : "Confirmar"}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                disabled={isConfirming || isSuccess}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={onCancel}
                disabled={isConfirming || isSuccess}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancelar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}