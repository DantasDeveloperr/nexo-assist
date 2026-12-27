import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";
import { getAuthenticatedEmployee } from "../../../../server/auth/current-employee";
import { changePassword } from "../../../../server/auth/change-password";

vi.mock("../../../../server/auth/current-employee", () => ({
  getAuthenticatedEmployee: vi.fn(),
}));
vi.mock("../../../../server/auth/change-password", () => ({
  changePassword: vi.fn(),
}));

describe("POST /api/auth/change-password", () => {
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
        body: JSON.stringify({ currentPassword: "x", newPassword: "y" }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("retorna 400 com body inválido", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ currentPassword: "x", newPassword: "curta" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("retorna 400 quando a senha atual está incorreta", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(changePassword).mockResolvedValue({
      outcome: "INVALID_CURRENT_PASSWORD",
    } as never);
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: "errada",
          newPassword: "NovaSenha@2026#",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("retorna 200 quando a senha é alterada", async () => {
    vi.mocked(getAuthenticatedEmployee).mockResolvedValue(employee as never);
    vi.mocked(changePassword).mockResolvedValue({ outcome: "CHANGED" } as never);
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: "Nexo@2026#TI!",
          newPassword: "NovaSenha@2026#",
        }),
      }),
    );
    expect(res.status).toBe(200);
  });
});