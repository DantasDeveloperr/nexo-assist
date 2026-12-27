import { prisma } from "../../db/prisma";

interface ReleaseConversationInput {
  conversationId: string;
  analystId: string;
  reason?: string;
}

export async function releaseConversation({
  conversationId,
  analystId,
  reason = "RELEASED_BY_ANALYST",
}: ReleaseConversationInput) {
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
    return { outcome: "CLOSED" as const };
  }

  if (conversation.assignedAnalystId !== analystId) {
    return { outcome: "NOT_ASSIGNED" as const };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const now = new Date();

    await tx.analystAssignment.updateMany({
      where: {
        conversationId,
        analystId,
        releasedAt: null,
      },
      data: {
        releasedAt: now,
        releaseReason: reason,
      },
    });

    const updatedConversation = await tx.conversation.update({
      where: { id: conversationId },
      data: {
        status: "ACTIVE",
        assignedAnalystId: null,
        waitingForEmployee: false,
      },
      select: {
        id: true,
        status: true,
        assignedAnalystId: true,
      },
    });

    return { updatedConversation };
  });

  return { outcome: "RELEASED" as const, ...updated };
}