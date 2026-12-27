import { beforeEach, describe, expect, it, vi } from "vitest";
import { compare, hash } from "bcryptjs";

import { prisma } from "../db/prisma";
import { changePassword } from "./change-password";

vi.mock("bcryptjs", () => ({
  compare: vi.fn(),
  hash: vi.fn(),
}));

vi.mock("../db/prisma", () => ({
  prisma: {
    employee: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe("changePassword", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lança erro quando o id está vazio", async () => {
    await expect(
      changePassword({
        employeeId: " ",
        currentPassword: "x",
        newPassword: "y",
      }),
    ).rejects.toThrow("Identificador do funcionário é obrigatório.");
  });

  it("lança erro quando a nova senha tem menos de 12 caracteres", async () => {
    await expect(
      changePassword({
        employeeId: "emp-1",
        currentPassword: "x",
        newPassword: "short",
      }),
    ).rejects.toThrow("A nova senha deve ter pelo menos 12 caracteres.");
  });

  it("lança erro quando a nova senha é igual à atual", async () => {
    await expect(
      changePassword({
        employeeId: "emp-1",
        currentPassword: "Nexo@2026#TI!",
        newPassword: "Nexo@2026#TI!",
      }),
    ).rejects.toThrow("A nova senha deve ser diferente da atual.");
  });

  it("retorna NOT_FOUND quando o funcionário não existe", async () => {
    vi.mocked(prisma.employee.findUnique).mockResolvedValue(null);

    const result = await changePassword({
      employeeId: "emp-1",
      currentPassword: "Nexo@2026#TI!",
      newPassword: "NovaSenha@2026#",
    });

    expect(result.outcome).toBe("NOT_FOUND");
  });

  it("retorna INVALID_CURRENT_PASSWORD quando a senha atual não confere", async () => {
    vi.mocked(prisma.employee.findUnique).mockResolvedValue({
      id: "emp-1",
      passwordHash: "hash",
    } as never);
    vi.mocked(compare).mockResolvedValue(false as never);

    const result = await changePassword({
      employeeId: "emp-1",
      currentPassword: "errada",
      newPassword: "NovaSenha@2026#",
    });

    expect(result.outcome).toBe("INVALID_CURRENT_PASSWORD");
  });

  it("altera a senha e retorna CHANGED", async () => {
    vi.mocked(prisma.employee.findUnique).mockResolvedValue({
      id: "emp-1",
      passwordHash: "hash",
    } as never);
    vi.mocked(compare).mockResolvedValue(true as never);
    vi.mocked(hash).mockResolvedValue("new-hash" as never);
    vi.mocked(prisma.employee.update).mockResolvedValue({} as never);

    const result = await changePassword({
      employeeId: "emp-1",
      currentPassword: "Nexo@2026#TI!",
      newPassword: "NovaSenha@2026#",
    });

    expect(result.outcome).toBe("CHANGED");
    expect(prisma.employee.update).toHaveBeenCalledWith({
      where: { id: "emp-1" },
      data: { passwordHash: "new-hash" },
    });
  });
});