import { prisma } from "../../db/prisma";

export type AnalystConversationFilter =
  | "WAITING_FOR_ANALYST"
  | "ACTIVE"
  | "MINE"
  | "CLOSED"
  | "ALL";

interface ListAnalystConversationsInput {
  analystId: string;
  filter?: AnalystConversationFilter;
  scope?: "ALL" | "MINE";
}

export async function listAnalystConversations({
  analystId,
  filter = "ALL",
  scope = "ALL",
}: ListAnalystConversationsInput) {
  const where: Record<string, unknown> = {
    deletedAt: null,
  };

  if (scope === "MINE") {
    where.assignedAnalystId = analystId;
  }

  switch (filter) {
    case "WAITING_FOR_ANALYST":
      where.status = "WAITING_FOR_ANALYST";
      break;
    case "ACTIVE":
      where.status = "ACTIVE";
      break;
    case "MINE":
      where.assignedAnalystId = analystId;
      where.status = { in: ["IN_PROGRESS"] };
      break;
    case "CLOSED":
      where.status = "CLOSED";
      break;
    case "ALL":
    default:
      break;
  }

  const conversations = await prisma.conversation.findMany({
    where,
    orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      status: true,
      waitingForEmployee: true,
      assignedAnalystId: true,
      lastMessageAt: true,
      createdAt: true,
      updatedAt: true,
      closedAt: true,
      employee: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignedAnalyst: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: { messages: true },
      },
    },
  });

  return conversations;
}