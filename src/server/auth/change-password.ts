import { compare, hash } from "bcryptjs";

import { prisma } from "../db/prisma";

interface ChangePasswordInput {
  employeeId: string;
  currentPassword: string;
  newPassword: string;
}

export async function changePassword({
  employeeId,
  currentPassword,
  newPassword,
}: ChangePasswordInput) {
  if (!employeeId.trim()) {
    throw new Error("Identificador do funcionário é obrigatório.");
  }
  if (!currentPassword || !newPassword) {
    throw new Error("As senhas são obrigatórias.");
  }
  if (newPassword.length < 12) {
    throw new Error("A nova senha deve ter pelo menos 12 caracteres.");
  }
  if (newPassword === currentPassword) {
    throw new Error("A nova senha deve ser diferente da atual.");
  }

  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, passwordHash: true },
  });

  if (!employee) {
    return { outcome: "NOT_FOUND" as const };
  }

  const matches = await compare(currentPassword, employee.passwordHash);
  if (!matches) {
    return { outcome: "INVALID_CURRENT_PASSWORD" as const };
  }

  const passwordHash = await hash(newPassword, 12);

  await prisma.employee.update({
    where: { id: employeeId },
    data: { passwordHash },
  });

  return { outcome: "CHANGED" as const };
}