export default function PerfilPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-slate-800">Meu perfil</h1>
        <p className="mt-2 text-sm text-slate-500">
          Tela em construção — será implementada na próxima entrega.
        </p>
        <a
          href="/"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          ← Voltar ao atendimento
        </a>
      </div>
    </main>
  );
}