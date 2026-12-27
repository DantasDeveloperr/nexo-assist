import { NextResponse } from "next/server";

import { getAuthenticatedAnalyst } from "../../../../../server/auth/current-analyst";
import { closeConversation } from "../../../../../server/application/conversations/close-conversation";

interface RouteContext {
  params: Promise<{ conversationId: string }>;
}

export async function POST(_request: Request, { params }: RouteContext) {
  try {
    const analyst = await getAuthenticatedAnalyst();
    if (!analyst) {
      return NextResponse.json(
        { error: "Acesso restrito a analistas." },
        { status: 403 },
      );
    }

    const { conversationId } = await params;
    const result = await closeConversation({
      conversationId,
      analystId: analyst.id,
    });

    if (result.outcome === "NOT_FOUND") {
      return NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });
    }
    if (result.outcome === "ALREADY_CLOSED") {
      return NextResponse.json({ error: "Conversa já encerrada." }, { status: 409 });
    }
    if (result.outcome === "NOT_ASSIGNED") {
      return NextResponse.json(
        { error: "Você não é o analista responsável por esta conversa." },
        { status: 403 },
      );
    }

    return NextResponse.json(
      { message: "Atendimento encerrado.", data: result.conversation },
      { status: 200 },
    );
  } catch (error) {
    console.error("Erro ao encerrar conversa:", error);
    return NextResponse.json(
      { error: "Não foi possível encerrar a conversa." },
      { status: 500 },
    );
  }
}