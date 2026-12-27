"use client";

export interface AnalystConversation {
  id: string;
  title: string;
  status: string;
  waitingForEmployee: boolean;
  assignedAnalystId: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  employee: { id: string; name: string; email: string };
  assignedAnalyst: { id: string; name: string } | null;
  _count: { messages: number };
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Com o agent",
  WAITING_FOR_ANALYST: "Para você",
  IN_PROGRESS: "Em atendimento",
  CLOSED: "Resolvida",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-slate-100 text-slate-600",
  WAITING_FOR_ANALYST: "bg-amber-50 text-amber-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  CLOSED: "bg-emerald-50 text-emerald-700",
};

interface ConversationListProps {
  conversations: AnalystConversation[];
  selectedId: string | null;
  filter: string;
  onSelect: (id: string) => void;
  onChangeFilter: (filter: string) => void;
}

const FILTERS = [
  { value: "WAITING_FOR_ANALYST", label: "Para você" },
  { value: "ACTIVE", label: "Com o agent" },
  { value: "MINE", label: "Meus" },
  { value: "CLOSED", label: "Resolvidas" },
  { value: "ALL", label: "Todas" },
];

export function ConversationList({
  conversations,
  selectedId,
  filter,
  onSelect,
  onChangeFilter,
}: ConversationListProps) {
  return (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-3">
        <p className="text-xs font-semibold text-slate-700">Conversas</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => onChangeFilter(f.value)}
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                filter === f.value
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="flex-1 overflow-y-auto">
        {conversations.length === 0 && (
          <li className="p-4 text-xs text-slate-400">
            Nenhuma conversa neste filtro.
          </li>
        )}
        {conversations.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              className={`w-full border-b border-slate-100 px-3 py-2 text-left transition ${
                selectedId === c.id ? "bg-blue-50" : "hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-slate-800">
                  {c.employee.name}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                    STATUS_COLORS[c.status] ?? "bg-slate-100 text-slate-600"
                  }`}
                >
                  {STATUS_LABELS[c.status] ?? c.status}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {c.title} · {c._count.messages} mensagens
              </p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}