import { NextResponse } from "next/server";
import { z } from "zod";

import { getAuthenticatedAnalyst } from "../../../../../server/auth/current-analyst";
import { sendAnalystMessage } from "../../../../../server/application/conversations/send-analyst-message";

const bodySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "A mensagem não pode ser vazia.")
    .max(2000, "A mensagem deve ter no máximo 2000 caracteres."),
});

interface RouteContext {
  params: Promise<{ conversationId: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const analyst = await getAuthenticatedAnalyst();
    if (!analyst) {
      return NextResponse.json(
        { error: "Acesso restrito a analistas." },
        { status: 403 },
      );
    }

    const { conversationId } = await params;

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
        { error: "Mensagem inválida.", details: validation.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const result = await sendAnalystMessage({
      conversationId,
      analystId: analyst.id,
      content: validation.data.content,
    });

    if (result.outcome === "NOT_FOUND") {
      return NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });
    }
    if (result.outcome === "CLOSED") {
      return NextResponse.json(
        { error: "Não é possível enviar mensagens para uma conversa encerrada." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { message: "Mensagem enviada.", data: result.message },
      { status: 201 },
    );
  } catch (error) {
    console.error("Erro ao enviar mensagem do analista:", error);
    return NextResponse.json(
      { error: "Não foi possível enviar a mensagem." },
      { status: 500 },
    );
  }
}