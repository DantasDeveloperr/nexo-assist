import { prisma } from "../../db/prisma";

interface SendAnalystMessageInput {
  conversationId: string;
  analystId: string;
  content: string;
}

export async function sendAnalystMessage({
  conversationId,
  analystId,
  content,
}: SendAnalystMessageInput) {
  if (!conversationId.trim() || !analystId.trim()) {
    throw new Error("Identificadores obrigatórios.");
  }
  if (!content.trim()) {
    throw new Error("O conteúdo da mensagem é obrigatório.");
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

  const message = await prisma.message.create({
    data: {
      conversationId,
      senderEmployeeId: analystId,
      senderType: "ANALYST",
      content: content.trim(),
      processingStatus: "NOT_REQUIRED",
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { lastMessageAt: new Date() },
  });

  return { outcome: "SENT" as const, message };
}