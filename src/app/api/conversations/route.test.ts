import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "./route";
import { getAuthenticatedEmployee } from "../../../server/auth/current-employee";
import { createConversation } from "../../../server/application/conversations/create-conversation";
import { listConversations } from "../../../server/application/conversations/list-conversations";

vi.mock("../../../server/auth/current-employee", () => ({
  getAuthenticatedEmployee: vi.fn(),
}));
vi.mock("../../../server/application/conversations/create-conversation", () => ({
  createConversation: vi.fn(),
}));
vi.mock("../../../server/application/conversations/list-conversations", () => ({
  listConversations: vi.fn(),
}));

describe("/api/conversations", () => {
  const employee = {
    id: "emp-1",
    name: "Ana",
    email: "ana@nexo.com.br",
    role: "EMPLOYEE",
  };

  beforeEach(() => vi.clearAllMocks());

  it("GET retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("GET retorna 200 com a lista de conversas", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(listConversations).mockResolvedValue([{ id: "conv-1" }] as never);
    const res = await GET();
    expect(res.status).toBe(200);
  });

  it("GET retorna 500 quando ocorre uma falha ao listar conversas", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(listConversations).mockRejectedValue(new Error("Falha simulada no banco"));
    const res = await GET();
    expect(res.status).toBe(500);
  });

  it("POST retorna 401 sem autenticação", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(null);
    const res = await POST();
    expect(res.status).toBe(401);
  });

  it("POST retorna 201 ao criar conversa", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(createConversation).mockResolvedValue({ id: "conv-1" } as never);
    const res = await POST();
    expect(res.status).toBe(201);
  });

  it("POST retorna 500 quando ocorre uma falha ao criar conversa", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(createConversation).mockRejectedValue(new Error("Falha simulada no banco"));
    const res = await POST();
    expect(res.status).toBe(500);
  });
});