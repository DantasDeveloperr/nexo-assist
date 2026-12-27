import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "./route";
import { getAuthenticatedEmployee } from "../../../server/auth/current-employee";
import { createTicket } from "../../../server/application/tickets/create-ticket";
import { listTickets } from "../../../server/application/tickets/list-tickets";

vi.mock("../../../server/auth/current-employee", () => ({
  getAuthenticatedEmployee: vi.fn(),
}));
vi.mock("../../../server/application/tickets/create-ticket", () => ({
  createTicket: vi.fn(),
}));
vi.mock("../../../server/application/tickets/list-tickets", () => ({
  listTickets: vi.fn(),
}));

describe("/api/tickets", () => {
  const employee = {
    id: "emp-1",
    name: "Ana",
    email: "ana@nexo.com.br",
    role: "EMPLOYEE",
  };

  beforeEach(() => vi.clearAllMocks());

  it("GET retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await GET(new Request("http://x"));
    expect(res.status).toBe(401);
  });

  it("GET retorna 200 com a lista", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(listTickets).mockResolvedValue([{ id: "t-1" }] as never);
    const res = await GET(new Request("http://x"));
    expect(res.status).toBe(200);
  });

  it("GET retorna 500 quando o banco falha", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(listTickets).mockRejectedValue(new Error("Falha simulada no banco"));
    const res = await GET(new Request("http://x"));
    expect(res.status).toBe(500);
  });

  it("POST retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await POST(new Request("http://x", { method: "POST", body: JSON.stringify({}) }));
    expect(res.status).toBe(401);
  });

  it("POST retorna 500 quando o banco falha ao salvar", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(createTicket).mockRejectedValue(new Error("Falha simulada no banco"));
    const res = await POST(new Request("http://x", { method: "POST", body: JSON.stringify({
      title: "x", description: "x", type: "INC", category: "OTHER", priority: "LOW", affectedEmployeeId: "emp-1"
    }) }));
    expect(res.status).toBe(500);
  });
});