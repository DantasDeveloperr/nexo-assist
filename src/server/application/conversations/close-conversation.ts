import { prisma } from "../../db/prisma";

interface CloseConversationInput {
  conversationId: string;
  analystId: string;
}

export async function closeConversation({
  conversationId,
  analystId,
}: CloseConversationInput) {
  if (!conversationId.trim() || !analystId.trim()) {
    throw new Error("Identificadores obrigatórios.");
  }

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, deletedAt: null },
    select: { id: true, status: true, assignedAnalystId: true },
  });

  if (!conversation) {
    return { outcome: "NOT_FOUND" as const };
  }

  if (conversation.status === "CLOSED") {
    return { outcome: "ALREADY_CLOSED" as const };
  }

  if (conversation.assignedAnalystId !== analystId) {
    return { outcome: "NOT_ASSIGNED" as const };
  }

  const updated = await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      status: "CLOSED",
      closedAt: new Date(),
      waitingForEmployee: false,
    },
    select: {
      id: true,
      status: true,
      closedAt: true,
    },
  });

  return { outcome: "CLOSED" as const, conversation: updated };
}