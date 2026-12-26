"use client";

interface Employee {
  id: string;
  name: string;
  email: string;
}

interface SidebarProps {
  employee: Employee;
  isLoading: boolean;
  onLogout: () => void;
  onNavigateProfile: () => void;
}

export function Sidebar({
  employee,
  isLoading,
  onLogout,
  onNavigateProfile,
}: SidebarProps) {
  const initials = employee.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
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
          onClick={onNavigateProfile}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
        >
          <span className="text-base">👤</span>
          Meu perfil
        </button>
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
            {initials}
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
          onClick={onLogout}
          disabled={isLoading}
          className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          {isLoading ? "Saindo..." : "Sair"}
        </button>
      </div>
    </aside>
  );
}