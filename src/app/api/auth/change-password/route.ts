import { NextResponse } from "next/server";
import { z } from "zod";

import { getAuthenticatedEmployee } from "../../../../server/auth/current-employee";
import { changePassword } from "../../../../server/auth/change-password";

const bodySchema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual."),
    newPassword: z
      .string()
      .min(12, "A nova senha deve ter pelo menos 12 caracteres.")
      .max(128, "A nova senha deve ter no máximo 128 caracteres."),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const employee = await getAuthenticatedEmployee();
    if (!employee) {
      return NextResponse.json(
        { error: "Autenticação necessária." },
        { status: 401 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "O corpo da requisição deve conter um JSON válido." },
        { status: 400 },
      );
    }

    const validation = bodySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos.",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const result = await changePassword({
      employeeId: employee.id,
      currentPassword: validation.data.currentPassword,
      newPassword: validation.data.newPassword,
    });

    if (result.outcome === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Funcionário não encontrado." },
        { status: 404 },
      );
    }
    if (result.outcome === "INVALID_CURRENT_PASSWORD") {
      return NextResponse.json(
        { error: "A senha atual está incorreta." },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { message: "Senha alterada com sucesso." },
      { status: 200 },
    );
  } catch (error) {
    console.error("Erro ao alterar senha:", error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Não foi possível alterar a senha." },
      { status: 500 },
    );
  }
}