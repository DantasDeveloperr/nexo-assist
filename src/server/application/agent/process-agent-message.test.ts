import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockFindFirst,
  mockUpdateMany,
  mockTransaction,
  mockConversationFindFirst,
  mockMessageCount,
  mockDecisionCreate,
  mockMessageCreate,
  mockMessageUpdate,
  mockConversationUpdate,
  mockInterpretTicketMessage,
  mockResolveKnowledgeAnswer,
} = vi.hoisted(() => ({
  mockFindFirst: vi.fn(),
  mockUpdateMany: vi.fn(),
  mockTransaction: vi.fn(),
  mockConversationFindFirst: vi.fn(),
  mockMessageCount: vi.fn(),
  mockDecisionCreate: vi.fn(),
  mockMessageCreate: vi.fn(),
  mockMessageUpdate: vi.fn(),
  mockConversationUpdate: vi.fn(),
  mockInterpretTicketMessage: vi.fn(),
  mockResolveKnowledgeAnswer: vi.fn(),
}));

vi.mock("../../db/prisma", () => ({
  prisma: {
    message: {
      findFirst: mockFindFirst,
      updateMany: mockUpdateMany,
    },
    $transaction: mockTransaction,
  },
}));

vi.mock("../../services/ticket-ai-assistant", () => ({
  interpretTicketMessage: mockInterpretTicketMessage,
}));

vi.mock("../../services/knowledge-base-answer", () => ({
  resolveKnowledgeAnswer: mockResolveKnowledgeAnswer,
}));

import { processAgentMessage } from "./process-agent-message";

describe("processAgentMessage", () => {
  const conversationId = "conversation-123";
  const messageId = "message-123";

  const modelInterpretation = {
    intent: "UNKNOWN" as const,
    understanding:
      "O funcionário relatou uma situação que precisa de esclarecimento.",
    confidence: 0.95,
    justification: "Não foi possível identificar uma intenção específica.",
    clarificationQuestion: "Poderia explicar melhor o que aconteceu?",
    ticketDraft: null,
  };

  const transaction = {
    conversation: {
      findFirst: mockConversationFindFirst,
      update: mockConversationUpdate,
    },
    message: {
      count: mockMessageCount,
      create: mockMessageCreate,
      update: mockMessageUpdate,
    },
    agentDecision: {
      create: mockDecisionCreate,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockFindFirst.mockResolvedValue({
      id: messageId,
      content: "Meu computador está apresentando um problema.",
      processingStatus: "PENDING",
      conversation: {
        id: conversationId,
        status: "ACTIVE",
        deletedAt: null,
      },
    });

    mockUpdateMany.mockResolvedValue({ count: 1 });

    mockTransaction.mockImplementation(async (callback) =>
      callback(transaction),
    );

    mockConversationFindFirst.mockResolvedValue({
      id: conversationId,
    });

    mockMessageCount.mockResolvedValue(2);

    mockDecisionCreate.mockResolvedValue({
      id: "decision-123",
    });

    mockMessageCreate.mockResolvedValue({
      id: "agent-message-123",
    });

    mockMessageUpdate.mockResolvedValue({});
    mockConversationUpdate.mockResolvedValue({});

    mockInterpretTicketMessage.mockResolvedValue(modelInterpretation);

    mockResolveKnowledgeAnswer.mockResolvedValue({
      status: "NOT_FOUND",
    });
  });

  it("retorna NOT_FOUND quando a mensagem nao existe", async () => {
    mockFindFirst.mockResolvedValue(null);

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(result).toEqual({
      status: "NOT_FOUND",
    });

    expect(mockInterpretTicketMessage).not.toHaveBeenCalled();
    expect(mockUpdateMany).not.toHaveBeenCalled();
  });

  it("ignora mensagens de conversas que nao estao ativas", async () => {
    mockFindFirst.mockResolvedValue({
      id: messageId,
      content: "Preciso de ajuda.",
      processingStatus: "PENDING",
      conversation: {
        id: conversationId,
        status: "WAITING_FOR_ANALYST",
        deletedAt: null,
      },
    });

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "CONVERSATION_NOT_ACTIVE",
    });

    expect(mockUpdateMany).not.toHaveBeenCalled();
    expect(mockInterpretTicketMessage).not.toHaveBeenCalled();
  });

  it("ignora mensagens que ja foram processadas ou reivindicadas", async () => {
    mockUpdateMany.mockResolvedValue({ count: 0 });

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "MESSAGE_ALREADY_PROCESSED_OR_CLAIMED",
    });

    expect(mockInterpretTicketMessage).not.toHaveBeenCalled();
  });

  it("processa a mensagem, registra a decisao e salva a resposta do agente", async () => {
    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ASK_CLARIFICATION",
    });

    expect(mockInterpretTicketMessage).toHaveBeenCalledWith(
      "Meu computador está apresentando um problema.",
    );

    expect(mockDecisionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        conversationId,
        messageId,
        intent: "UNKNOWN",
        action: "ASK_CLARIFICATION",
        outcome: "RESPONSE_SENT",
      }),
    });

    expect(mockMessageCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        conversationId,
        senderType: "AGENT",
        senderEmployeeId: null,
        content: "Poderia explicar melhor o que aconteceu?",
        processingStatus: "NOT_REQUIRED",
      }),
      select: {
        id: true,
      },
    });

    expect(mockMessageUpdate).toHaveBeenCalledWith({
      where: { id: messageId },
      data: {
        processingStatus: "COMPLETED",
      },
    });

    expect(mockConversationUpdate).toHaveBeenCalledWith({
      where: { id: conversationId },
      data: {
        lastMessageAt: expect.any(Date),
      },
    });
  });

  it("consulta a central de ajuda e responde quando encontra um artigo aplicavel", async () => {
    const employeeMessage = "Estou com erro 809 na VPN do Windows 10.";

    mockFindFirst.mockResolvedValue({
      id: messageId,
      content: employeeMessage,
      processingStatus: "PENDING",
      conversation: {
        id: conversationId,
        status: "ACTIVE",
        deletedAt: null,
      },
    });

    mockInterpretTicketMessage.mockResolvedValueOnce({
      ...modelInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding:
        "O funcionário precisa de orientação sobre o erro 809 da VPN.",
      clarificationQuestion: null,
    });

    mockResolveKnowledgeAnswer.mockReturnValue({
      status: "ANSWER",
      articleId: "VPN-001",
      title: "Erro 809 na VPN",
      content:
        "Reinstale o cliente VPN pelo portal e reinicie o computador.",
    });

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(mockInterpretTicketMessage).toHaveBeenCalledWith(employeeMessage);

    expect(mockDecisionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        intent: "KNOWLEDGE_QUERY",
        action: "ANSWER_FROM_KNOWLEDGE",
        outcome: "KNOWLEDGE_ARTICLE_FOUND",
      }),
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
    });

    expect(mockResolveKnowledgeAnswer).toHaveBeenCalledWith(employeeMessage);

    expect(mockMessageCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        conversationId,
        senderType: "AGENT",
        content: expect.stringContaining(
          "Reinstale o cliente VPN pelo portal e reinicie o computador.",
        ),
      }),
      select: {
        id: true,
      },
    });
  });

  it("solicita esclarecimento quando a central precisa identificar o sistema operacional", async () => {
    mockInterpretTicketMessage.mockResolvedValueOnce({
      ...modelInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding: "O funcionário precisa de ajuda com a VPN.",
      clarificationQuestion: null,
    });

    mockResolveKnowledgeAnswer.mockReturnValue({
      status: "NEEDS_CLARIFICATION",
      articleId: "VPN-001",
      question: "Você utiliza Windows 10 ou Windows 11?",
    });

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(mockDecisionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        intent: "KNOWLEDGE_QUERY",
        action: "ANSWER_FROM_KNOWLEDGE",
        outcome: "KNOWLEDGE_CLARIFICATION_REQUIRED",
      }),
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
    });

    expect(mockMessageCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        senderType: "AGENT",
        content: "Você utiliza Windows 10 ou Windows 11?",
      }),
      select: {
        id: true,
      },
    });
  });

  it("orienta a abertura de chamado quando o artigo nao se aplica ao sistema operacional", async () => {
    mockInterpretTicketMessage.mockResolvedValueOnce({
      ...modelInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding: "O funcionário relatou erro de VPN no Windows 11.",
      clarificationQuestion: null,
    });

    mockResolveKnowledgeAnswer.mockReturnValue({
      status: "NOT_APPLICABLE",
      articleId: "VPN-001",
      message:
        "Este procedimento é válido somente para Windows 10. Recomendo abrir um chamado com o Service Desk.",
    });

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(mockDecisionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        intent: "KNOWLEDGE_QUERY",
        action: "ANSWER_FROM_KNOWLEDGE",
        outcome: "KNOWLEDGE_ARTICLE_NOT_APPLICABLE",
      }),
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
    });

    expect(mockMessageCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        senderType: "AGENT",
        content: expect.stringContaining(
          "Este procedimento é válido somente para Windows 10.",
        ),
      }),
      select: {
        id: true,
      },
    });
  });

  it("orienta o funcionario quando nenhum artigo e encontrado", async () => {
    mockInterpretTicketMessage.mockResolvedValueOnce({
      ...modelInterpretation,
      intent: "KNOWLEDGE_QUERY",
      understanding:
        "O funcionário possui uma dúvida sem artigo correspondente.",
      clarificationQuestion: null,
    });

    mockResolveKnowledgeAnswer.mockReturnValue({
      status: "NOT_FOUND",
    });

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(mockDecisionCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        intent: "KNOWLEDGE_QUERY",
        action: "ANSWER_FROM_KNOWLEDGE",
        outcome: "KNOWLEDGE_ARTICLE_NOT_FOUND",
      }),
    });

    expect(result).toEqual({
      status: "PROCESSED",
      action: "ANSWER_FROM_KNOWLEDGE",
    });

    expect(mockMessageCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        senderType: "AGENT",
        content: expect.stringContaining("abrir um chamado"),
      }),
      select: {
        id: true,
      },
    });
  });

  it("nao envia resposta quando a conversa deixa de estar ativa", async () => {
    mockConversationFindFirst.mockResolvedValue(null);

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "RESPONSE_NOT_SENT",
    });

    expect(mockDecisionCreate).not.toHaveBeenCalled();
    expect(mockMessageCreate).not.toHaveBeenCalled();

    expect(mockMessageUpdate).toHaveBeenCalledWith({
      where: { id: messageId },
      data: {
        processingStatus: "NOT_REQUIRED",
      },
    });
  });

  it("nao envia resposta quando o limite de mensagens foi atingido", async () => {
    mockMessageCount.mockResolvedValue(31);

    const result = await processAgentMessage({
      conversationId,
      messageId,
    });

    expect(result).toEqual({
      status: "SKIPPED",
      reason: "RESPONSE_NOT_SENT",
    });

    expect(mockDecisionCreate).not.toHaveBeenCalled();
    expect(mockMessageCreate).not.toHaveBeenCalled();

    expect(mockMessageUpdate).toHaveBeenCalledWith({
      where: { id: messageId },
      data: {
        processingStatus: "FAILED",
      },
    });
  });

  it("marca a mensagem como FAILED quando ocorre uma falha no processamento", async () => {
    mockInterpretTicketMessage.mockRejectedValue(
      new Error("Falha simulada no Gemini."),
    );

    await expect(
      processAgentMessage({
        conversationId,
        messageId,
      }),
    ).rejects.toThrow("Falha simulada no Gemini.");

    expect(mockUpdateMany).toHaveBeenLastCalledWith({
      where: {
        id: messageId,
        processingStatus: "PROCESSING",
      },
      data: {
        processingStatus: "FAILED",
      },
    });
  });
});
