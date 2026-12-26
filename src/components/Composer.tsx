"use client";

import { type KeyboardEvent } from "react";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  isSending: boolean;
  remaining: number;
  error: string;
}

export function Composer({
  value,
  onChange,
  onSend,
  isSending,
  remaining,
  error,
}: ComposerProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSend();
    }
  }

  return (
    <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-8">
      <div className="mx-auto max-w-3xl">
        {error && (
          <div
            role="alert"
            className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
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
            onClick={onSend}
            disabled={isSending || !value.trim() || remaining <= 0}
            className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? "Enviando..." : "↑ Enviar"}
          </button>
        </div>
      </div>
    </div>
  );
}