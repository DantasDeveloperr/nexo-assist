import { NextResponse } from "next/server";
import { z } from "zod";

import { getAuthenticatedEmployee } from "../../../../../server/auth/current-employee";
import { addTicketComment } from "../../../../../server/application/tickets/add-ticket-comment";

const bodySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "O conteúdo do comentário é obrigatório.")
    .max(2000, "O comentário deve ter no máximo 2000 caracteres."),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const employee = await getAuthenticatedEmployee();
    if (!employee) {
      return NextResponse.json(
        { error: "Autenticação necessária." },
        { status: 401 },
      );
    }

    const { id } = await params;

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
          error: "Os dados do comentário são inválidos.",
          details: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    const result = await addTicketComment({
      ticketId: id,
      employeeId: employee.id,
      content: validation.data.content,
    });

    if (result.outcome === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Chamado não encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        message: "Informação adicionada ao chamado.",
        data: result.comment,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Erro ao adicionar comentário:", error);
    return NextResponse.json(
      { error: "Não foi possível adicionar a informação." },
      { status: 500 },
    );
  }
}