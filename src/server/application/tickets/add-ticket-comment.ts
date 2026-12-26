import { prisma } from "../../db/prisma";

interface AddTicketCommentInput {
  ticketId: string;
  employeeId: string;
  content: string;
}

export async function addTicketComment({
  ticketId,
  employeeId,
  content,
}: AddTicketCommentInput) {
  if (!ticketId.trim() || !employeeId.trim()) {
    throw new Error("Identificadores obrigatórios.");
  }
  if (!content.trim()) {
    throw new Error("O conteúdo do comentário é obrigatório.");
  }

  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      requestedByEmployeeId: employeeId,
    },
    select: { id: true, title: true },
  });

  if (!ticket) {
    return { outcome: "NOT_FOUND" as const };
  }

  const comment = await prisma.ticketComment.create({
    data: {
      ticketId,
      authorId: employeeId,
      content: content.trim(),
    },
  });

  return { outcome: "CREATED" as const, comment };
}