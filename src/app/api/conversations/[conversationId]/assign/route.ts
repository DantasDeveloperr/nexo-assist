import { NextResponse } from "next/server";

import { getAuthenticatedAnalyst } from "../../../../../server/auth/current-analyst";
import { assignConversation } from "../../../../../server/application/conversations/assign-conversation";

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
    const result = await assignConversation({
      conversationId,
      analystId: analyst.id,
    });

    if (result.outcome === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Conversa não encontrada." },
        { status: 404 },
      );
    }
    if (result.outcome === "CLOSED") {
      return NextResponse.json(
        { error: "Conversa já encerrada." },
        { status: 409 },
      );
    }
    if (result.outcome === "ALREADY_ASSIGNED") {
      return NextResponse.json(
        { message: "Você já assumiu esta conversa." },
        { status: 200 },
      );
    }

    return NextResponse.json(
      { message: "Atendimento assumido.", data: result.updatedConversation },
      { status: 200 },
    );
  } catch (error) {
    console.error("Erro ao assumir conversa:", error);
    return NextResponse.json(
      { error: "Não foi possível assumir a conversa." },
      { status: 500 },
    );
  }
}