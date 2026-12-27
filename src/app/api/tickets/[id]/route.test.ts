import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, PATCH } from "./route";
import { getAuthenticatedEmployee } from "../../../../server/auth/current-employee";
import { getTicket } from "../../../../server/application/tickets/get-ticket";
import { updateTicket } from "../../../../server/application/tickets/update-ticket";

vi.mock("../../../../server/auth/current-employee", () => ({
  getAuthenticatedEmployee: vi.fn(),
}));
vi.mock("../../../../server/application/tickets/get-ticket", () => ({
  getTicket: vi.fn(),
}));
vi.mock("../../../../server/application/tickets/update-ticket", () => ({
  updateTicket: vi.fn(),
}));

describe("/api/tickets/[id]", () => {
  const employee = {
    id: "emp-1",
    name: "Ana",
    email: "ana@nexo.com.br",
    role: "EMPLOYEE",
  };

  beforeEach(() => vi.clearAllMocks());

  it("GET retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await GET(new Request("http://x"), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(401);
  });

  it("GET retorna 404 quando o chamado não existe", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(getTicket).mockResolvedValue(null);
    const res = await GET(new Request("http://x"), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(404);
  });

  it("GET retorna 200 com o chamado", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(getTicket).mockResolvedValue({ id: "t-1" } as never);
    const res = await GET(new Request("http://x"), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(200);
  });

  it("GET retorna 500 quando o banco falha", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(getTicket).mockRejectedValue(new Error("Falha simulada no banco"));
    const res = await GET(new Request("http://x"), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(500);
  });

  it("PATCH retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ status: "RESOLVED" }) }), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(401);
  });

  it("PATCH retorna 500 quando o banco falha ao atualizar", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(updateTicket).mockRejectedValue(new Error("Falha simulada no banco"));
    const res = await PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ status: "RESOLVED" }) }), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(500);
  });
});