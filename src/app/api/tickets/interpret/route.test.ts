import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock("../../../../server/auth/current-employee", () => ({
  getAuthenticatedEmployee: vi.fn(),
}));
vi.mock("../../../../server/services/ticket-ai-assistant", () => ({
  interpretTicketMessage: vi.fn(),
}));

import { POST } from "./route";
import { getAuthenticatedEmployee } from "../../../../server/auth/current-employee";
import { interpretTicketMessage } from "../../../../server/services/ticket-ai-assistant";

describe("POST /api/tickets/interpret", () => {
  const employee = {
    id: "emp-1",
    name: "Ana",
    email: "ana@nexo.com.br",
    role: "EMPLOYEE",
  };

  beforeEach(() => vi.clearAllMocks());

  it("retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ message: "Meu notebook não conecta na VPN." }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("retorna 400 quando o body é inválido", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ message: "" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("retorna 503 quando a chave do Gemini não está configurada", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(interpretTicketMessage).mockRejectedValue(
      new Error("A variável GEMINI_API_KEY não está configurada."),
    );
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ message: "Meu notebook não conecta na VPN." }),
      }),
    );
    expect(res.status).toBe(503);
  });

  it("retorna 502 quando ocorre uma falha na interpretação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(interpretTicketMessage).mockRejectedValue(
      new Error("Falha ao interpretar relato de chamado com IA."),
    );
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ message: "Meu notebook não conecta na VPN." }),
      }),
    );
    expect(res.status).toBe(502);
  });
});