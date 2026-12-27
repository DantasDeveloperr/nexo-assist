"use client";

interface EmployeePanelProps {
  employee: { id: string; name: string; email: string } | null;
  status: string;
  assignedAnalystName: string | null;
}

export function EmployeePanel({
  employee,
  status,
  assignedAnalystName,
}: EmployeePanelProps) {
  if (!employee) {
    return (
      <div className="hidden h-full w-64 border-l border-slate-200 bg-white p-4 lg:block">
        <p className="text-xs text-slate-400">Selecione uma conversa.</p>
      </div>
    );
  }

  return (
    <aside className="hidden h-full w-64 border-l border-slate-200 bg-white p-4 lg:block">
      <p className="text-xs font-semibold text-slate-700">Funcionário</p>
      <p className="mt-2 text-sm font-medium text-slate-800">
        {employee.name}
      </p>
      <p className="text-[11px] text-slate-500">{employee.email}</p>

      <div className="mt-4 space-y-2 text-[11px]">
        <div>
          <p className="text-slate-400">Status da conversa</p>
          <p className="font-medium text-slate-700">{status}</p>
        </div>
        <div>
          <p className="text-slate-400">Responsável</p>
          <p className="font-medium text-slate-700">
            {assignedAnalystName ?? "Não atribuído"}
          </p>
        </div>
      </div>
    </aside>
  );
}