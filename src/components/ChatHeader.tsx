interface ChatHeaderProps {
  messagesUsed: number;
  maxMessages: number;
}

export function ChatHeader({ messagesUsed, maxMessages }: ChatHeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span>Service desk de TI</span>
        <span>›</span>
        <span className="font-medium text-slate-800">Atendimento</span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[11px] text-slate-400">
          {messagesUsed}/{maxMessages} mensagens nesta sessão
        </span>
        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Assistente online
        </div>
      </div>
    </header>
  );
}