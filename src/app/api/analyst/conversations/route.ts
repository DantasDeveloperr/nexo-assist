import { NextResponse } from "next/server";

import { getAuthenticatedAnalyst } from "../../../../server/auth/current-analyst";
import {
  listAnalystConversations,
  type AnalystConversationFilter,
} from "../../../../server/application/conversations/list-analyst-conversations";

const VALID_FILTERS: AnalystConversationFilter[] = [
  "WAITING_FOR_ANALYST",
  "ACTIVE",
  "MINE",
  "CLOSED",
  "ALL",
];

export async function GET(request: Request) {
  try {
    const analyst = await getAuthenticatedAnalyst();
    if (!analyst) {
      return NextResponse.json(
        { error: "Acesso restrito a analistas." },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const filterParam = searchParams.get("filter");
    const filter =
      filterParam && VALID_FILTERS.includes(filterParam as AnalystConversationFilter)
        ? (filterParam as AnalystConversationFilter)
        : "ALL";

    const conversations = await listAnalystConversations({
      analystId: analyst.id,
      filter,
      scope: "ALL",
    });

    return NextResponse.json(
      { count: conversations.length, data: conversations },
      { status: 200 },
    );
  } catch (error) {
    console.error("Erro ao listar conversas do analista:", error);
    return NextResponse.json(
      { error: "Não foi possível consultar as conversas." },
      { status: 500 },
    );
  }
}