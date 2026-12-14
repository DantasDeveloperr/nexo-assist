import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "../../db/prisma";
import { processAgentMessage } from "./process-agent-message";
import { interpretTicketMessage } from "../../services/ticket-ai-assistant";
import { resolveKnowledgeAnswer } from "../../services/knowledge-base-answer";

vi.mock("../../db/prisma", () => ({
  prisma: {
    message: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
    },
    conversation: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    agentDecision: {
      create: vi.fn(),
    },
    $transaction: vi.fn((callback) =>
      callback({
        conversation: {
          findFirst: vi.fn(),
          update: vi.fn(),
        },
        message: {
          count: vi.fn(),
          create: vi.fn(),
          update: vi.fn(),
        },
        agentDecision: {
          create: vi.fn(),
        },
      }),
    ),
  },
}));

vi.mock("../../services/ticket-ai-assistant", () => ({
  interpretTicketMessage: vi.fn(),
}));

vi.mock("../../services/knowledge-base-answer", () => ({
  resolveKnowledgeAnswer: vi.fn(),
}));

describe("processAgentMessage", () => {
  const baseMessage = {
    id: "msg-1",
    content: "Meu notebook não conecta na VPN. Erro 809.",
    processingStatus: "PENDING",
    conversation: {
      id: "conv-1",
      status: "ACTIVE",
      deletedAt: null,
    },
  };

  const baseInterpretation = {
    intent: "UNKNOWN" as const,
    understanding:
      "O funcionário relatou uma situação que precisa de esclarecimento.",
    confidence: 0.95,
    justification: "Não foi possível identificar uma intenção específica.",
    clarificationQuestion: "Poderia explicar melhor?",
    ticketDraft: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna NOT_FOUND quando a mensagem nao existe", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(null);

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({ status: "NOT_FOUND" });
  });

  it("ignora mensagens de conversas que nao estao ativas", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue({
      ...baseMessage,
      conversation: {
        id: "conv-1",
        status: "CLOSED",
        deletedAt: null,
      },
    } as never);

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "CONVERSATION_NOT_ACTIVE",
    });
  });

  it("ignora mensagens que ja foram processadas ou reivindicadas", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 0 });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "MESSAGE_ALREADY_PROCESSED_OR_CLAIMED",
    });
  });

  it("processa a mensagem, registra a decisao e salva a resposta do agente", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue(
      baseInterpretation as never,
    );

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue({ id: "conv-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ASK_CLARIFICATION",
      trace: {
        intent: "UNKNOWN",
        understanding:
          "O funcionário relatou uma situação que precisa de esclarecimento.",
        confidence: 0.95,
        justification: "Não foi possível identificar uma intenção específica.",
        outcome: "CLARIFICATION_REQUESTED",
      },
    });
  });

  it("consulta a central de ajuda e responde quando encontra um artigo aplicavel", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue({
      ...baseInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding:
        "O funcionário precisa de orientação sobre o erro 809 da VPN.",
    } as never);
    vi.mocked(resolveKnowledgeAnswer).mockReturnValue({
      status: "ANSWER",
      articleTitle: "VPN com erro 809",
      content: "Reinstale o cliente de VPN.",
    } as never);

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue({ id: "conv-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
      trace: {
        intent: "KNOWLEDGE_QUERY",
        understanding:
          "O funcionário precisa de orientação sobre o erro 809 da VPN.",
        confidence: 0.95,
        justification: "Não foi possível identificar uma intenção específica.",
        outcome: "KNOWLEDGE_ARTICLE_FOUND",
      },
    });
  });

  it("solicita esclarecimento quando a central precisa identificar o sistema operacional", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue({
      ...baseInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding: "O funcionário precisa de ajuda com a VPN.",
    } as never);
    vi.mocked(resolveKnowledgeAnswer).mockReturnValue({
      status: "NEEDS_CLARIFICATION",
      question: "Qual é o seu sistema operacional?",
    } as never);

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue({ id: "conv-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
      trace: {
        intent: "KNOWLEDGE_QUERY",
        understanding: "O funcionário precisa de ajuda com a VPN.",
        confidence: 0.95,
        justification: "Não foi possível identificar uma intenção específica.",
        outcome: "KNOWLEDGE_CLARIFICATION_REQUIRED",
      },
    });
  });

  it("orienta a abertura de chamado quando o artigo nao se aplica ao sistema operacional", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue({
      ...baseInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding: "O funcionário relatou erro de VPN no Windows 11.",
    } as never);
    vi.mocked(resolveKnowledgeAnswer).mockReturnValue({
      status: "NOT_APPLICABLE",
      message: "O artigo vale apenas para Windows 10.",
    } as never);

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue({ id: "conv-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
      trace: {
        intent: "KNOWLEDGE_QUERY",
        understanding: "O funcionário relatou erro de VPN no Windows 11.",
        confidence: 0.95,
        justification: "Não foi possível identificar uma intenção específica.",
        outcome: "KNOWLEDGE_ARTICLE_NOT_APPLICABLE",
      },
    });
  });

  it("orienta o funcionario quando nenhum artigo e encontrado", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue({
      ...baseInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding:
        "O funcionário possui uma dúvida sem artigo correspondente.",
    } as never);
    vi.mocked(resolveKnowledgeAnswer).mockReturnValue({
      status: "NOT_FOUND",
    } as never);

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue({ id: "conv-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
      trace: {
        intent: "KNOWLEDGE_QUERY",
        understanding:
          "O funcionário possui uma dúvida sem artigo correspondente.",
        confidence: 0.95,
        justification: "Não foi possível identificar uma intenção específica.",
        outcome: "KNOWLEDGE_ARTICLE_NOT_FOUND",
      },
    });
  });

  it("nao envia resposta quando a conversa deixa de estar ativa", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue(
      baseInterpretation as never,
    );

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue(null),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "RESPONSE_NOT_SENT",
    });
  });

  it("nao envia resposta quando o limite de mensagens foi atingido", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockResolvedValue(
      baseInterpretation as never,
    );

    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
      const tx = {
        conversation: {
          findFirst: vi.fn().mockResolvedValue({ id: "conv-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        message: {
          count: vi.fn().mockResolvedValue(31),
          create: vi.fn().mockResolvedValue({ id: "agent-msg-1" }),
          update: vi.fn().mockResolvedValue({}),
        },
        agentDecision: {
          create: vi.fn().mockResolvedValue({}),
        },
      };
      return callback(tx as never);
    });

    const result = await processAgentMessage({
      conversationId: "conv-1",
      messageId: "msg-1",
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "RESPONSE_NOT_SENT",
    });
  });

  it("marca a mensagem como FAILED quando ocorre uma falha no processamento", async () => {
    vi.mocked(prisma.message.findFirst).mockResolvedValue(
      baseMessage as never,
    );
    vi.mocked(prisma.message.updateMany).mockResolvedValue({ count: 1 });
    vi.mocked(interpretTicketMessage).mockRejectedValue(
      new Error("Falha simulada"),
    );

    await expect(
      processAgentMessage({
        conversationId: "conv-1",
        messageId: "msg-1",
      }),
    ).rejects.toThrow("Falha simulada");

    expect(prisma.message.updateMany).toHaveBeenCalledWith({
      where: {
        id: "msg-1",
        processingStatus: "PROCESSING",
      },
      data: {
        processingStatus: "FAILED",
      },
    });
  });
});