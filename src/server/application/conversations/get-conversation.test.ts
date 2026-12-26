import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "../../db/prisma";
import { getConversation } from "./get-conversation";

vi.mock("../../db/prisma", () => ({
  prisma: {
    conversation: {
      findFirst: vi.fn(),
    },
  },
}));

describe("getConversation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna a conversa com mensagens e decisões do agente", async () => {
    const conversation = {
      id: "conv-1",
      title: "Atendimento",
      status: "ACTIVE",
      waitingForEmployee: false,
      assignedAnalystId: null,
      lastMessageAt: new Date("2026-01-01T10:00:00Z"),
      createdAt: new Date("2026-01-01T09:00:00Z"),
      updatedAt: new Date("2026-01-01T10:00:00Z"),
      closedAt: null,
      assignedAnalyst: null,
      messages: [
        {
          id: "msg-1",
          senderType: "AGENT",
          content: "Resposta do agente",
          processingStatus: "NOT_REQUIRED",
          createdAt: new Date("2026-01-01T09:01:00Z"),
          sender: null,
          agentDecisions: [
            {
              intent: "KNOWLEDGE_QUERY",
              understanding: "Dúvida sobre VPN",
              action: "ANSWER_FROM_KNOWLEDGE",
              confidence: 0.9,
              justification: "Artigo encontrado",
              outcome: "KNOWLEDGE_ARTICLE_FOUND",
              draftJson: null,
              modelVersion: "gemini-3.5-flash-lite",
              promptVersion: null,
              createdAt: new Date("2026-01-01T09:01:00Z"),
            },
          ],
        },
      ],
    };

    vi.mocked(prisma.conversation.findFirst).mockResolvedValue(
      conversation as never,
    );

    const result = await getConversation("conv-1", "emp-1");

    expect(result).toEqual(conversation);

    expect(prisma.conversation.findFirst).toHaveBeenCalledWith({
      where: {
        id: "conv-1",
        employeeId: "emp-1",
        deletedAt: null,
      },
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
        assignedAnalyst: {
          select: {
            id: true,
            name: true,
          },
        },
        messages: {
          orderBy: {
            createdAt: "asc",
          },
          select: {
            id: true,
            senderType: true,
            content: true,
            processingStatus: true,
            createdAt: true,
            sender: {
              select: {
                id: true,
                name: true,
              },
            },
            agentDecisions: {
              select: {
                intent: true,
                understanding: true,
                action: true,
                confidence: true,
                justification: true,
                outcome: true,
                draftJson: true,
                modelVersion: true,
                promptVersion: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
  });

  it("retorna null quando a conversa não existe ou não pertence ao funcionário", async () => {
    vi.mocked(prisma.conversation.findFirst).mockResolvedValue(null);

    const result = await getConversation("conv-1", "emp-1");

    expect(result).toBeNull();
  });

  it("retorna null quando o identificador da conversa está vazio", async () => {
    const result = await getConversation("   ", "emp-1");

    expect(result).toBeNull();
    expect(prisma.conversation.findFirst).not.toHaveBeenCalled();
  });

  it("retorna null quando o identificador do funcionário está vazio", async () => {
    const result = await getConversation("conv-1", "   ");

    expect(result).toBeNull();
    expect(prisma.conversation.findFirst).not.toHaveBeenCalled();
  });

  it("retorna null quando os identificadores contêm apenas espaços", async () => {
    const result = await getConversation("  ", "  ");

    expect(result).toBeNull();
    expect(prisma.conversation.findFirst).not.toHaveBeenCalled();
  });

  it("propaga a falha quando o banco não consegue consultar a conversa", async () => {
    vi.mocked(prisma.conversation.findFirst).mockRejectedValue(
      new Error("Falha simulada no banco"),
    );

    await expect(getConversation("conv-1", "emp-1")).rejects.toThrow(
      "Falha simulada no banco",
    );
  });
});