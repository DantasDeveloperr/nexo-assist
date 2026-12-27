import { prisma } from "../../db/prisma";

interface AssignConversationInput {
  conversationId: string;
  analystId: string;
}

export async function assignConversation({
  conversationId,
  analystId,
}: AssignConversationInput) {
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

  if (
    conversation.status === "IN_PROGRESS" &&
    conversation.assignedAnalystId === analystId
  ) {
    return { outcome: "ALREADY_ASSIGNED" as const };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const assignment = await tx.analystAssignment.create({
      data: {
        conversationId,
        analystId,
      },
    });

    const updatedConversation = await tx.conversation.update({
      where: { id: conversationId },
      data: {
        status: "IN_PROGRESS",
        assignedAnalystId: analystId,
        waitingForEmployee: false,
      },
      select: {
        id: true,
        status: true,
        assignedAnalystId: true,
      },
    });

    return { assignment, updatedConversation };
  });

  return { outcome: "ASSIGNED" as const, ...updated };
}