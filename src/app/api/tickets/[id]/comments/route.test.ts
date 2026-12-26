import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";
import { getAuthenticatedEmployee } from "../../../../../server/auth/current-employee";
import { addTicketComment } from "../../../../../server/application/tickets/add-ticket-comment";

vi.mock("../../../../../server/auth/current-employee", () => ({
  getAuthenticatedEmployee: vi.fn(),
}));
vi.mock("../../../../../server/application/tickets/add-ticket-comment", () => ({
  addTicketComment: vi.fn(),
}));

describe("POST /api/tickets/[id]/comments", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await POST(new Request("http://x", { method: "POST", body: JSON.stringify({ content: "x" }) }), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(401);
  });

  it("retorna 400 com corpo inválido", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue({ id: "e-1" } as never);
    const res = await POST(new Request("http://x", { method: "POST", body: JSON.stringify({ content: "  " }) }), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(400);
  });

  it("retorna 404 quando chamado não encontrado", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue({ id: "e-1" } as never);
    vi.mocked(addTicketComment).mockResolvedValue({ outcome: "NOT_FOUND" } as never);
    const res = await POST(new Request("http://x", { method: "POST", body: JSON.stringify({ content: "x" }) }), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(404);
  });

  it("retorna 201 quando cria comentário", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue({ id: "e-1" } as never);
    vi.mocked(addTicketComment).mockResolvedValue({ outcome: "CREATED", comment: { id: "c-1" } } as never);
    const res = await POST(new Request("http://x", { method: "POST", body: JSON.stringify({ content: "x" }) }), { params: Promise.resolve({ id: "t-1" }) });
    expect(res.status).toBe(201);
  });
});