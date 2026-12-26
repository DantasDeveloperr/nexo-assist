import { prisma } from "../../db/prisma";
import { interpretTicketMessage } from "../../services/ticket-ai-assistant";
import { resolveKnowledgeAnswer } from "../../services/knowledge-base-answer";
import { orchestrateAgent } from "./orchestrate-agent";
import type { AgentInterpretation } from "../../../types/agent";

interface ProcessAgentMessageInput {
  conversationId: string;
  messageId: string;
}

export interface TicketDraft {
  title: string;
  description: string;
  type: "INC" | "REQ";
  category: string;
  priority: string;
  affectedScope: "SELF" | "TEAM" | "COMPANY";
}

export type ProcessAgentMessageResult =
  | {
      status: "PROCESSED";
      action: AgentInterpretation["action"];
      trace: {
        intent: string;
        understanding: string;
        confidence: number;
        justification: string;
        outcome: string;
      };
      draft?: TicketDraft;
    }
  | { status: "SKIPPED"; reason: string }
  | { status: "NOT_FOUND" };

interface AgentResponse {
  content: string;
  outcome: string;
  draft?: TicketDraft;
}

function buildAgentResponse(
  interpretation: AgentInterpretation,
  originalMessage: string,
): AgentResponse {
  switch (interpretation.action) {
    case "ASK_CLARIFICATION":
      return {
        content:
          interpretation.clarificationQuestion ??
          "Não consegui compreender completamente sua solicitação. Poderia explicar um pouco melhor?",
        outcome: "CLARIFICATION_REQUESTED",
      };

    case "REDIRECT_OUT_OF_SCOPE":
      return {
        content:
          "Posso ajudar com solicitações relacionadas à área de TI. " +
          "Para esse assunto, procure o setor responsável pelo atendimento.",
        outcome: "OUT_OF_SCOPE_REDIRECTED",
      };

    case "ANSWER_FROM_KNOWLEDGE": {
      const result = resolveKnowledgeAnswer(originalMessage);

      switch (result.status) {
        case "ANSWER":
          return {
            content:
              `Encontrei esta orientação na central de ajuda: **${result.articleTitle}**\n\n` +
              result.content,
            outcome: "KNOWLEDGE_ARTICLE_FOUND",
          };

        case "NEEDS_CLARIFICATION":
          return {
            content: result.question,
            outcome: "KNOWLEDGE_CLARIFICATION_REQUIRED",
          };

        case "NOT_APPLICABLE":
          return {
            content: result.message,
            outcome: "KNOWLEDGE_ARTICLE_NOT_APPLICABLE",
          };

        case "NOT_FOUND":
          return {
            content:
              "Não encontrei uma orientação correspondente na central de ajuda. " +
              "Para evitar passar uma instrução incorreta, recomendo abrir um chamado " +
              "para o Service Desk.",
            outcome: "KNOWLEDGE_ARTICLE_NOT_FOUND",
          };
      }
    }

    case "LIST_TICKETS":
      return {
        content:
          "Aqui estão os seus chamados abertos. (Esta mensagem será substituída pelos cards de chamados no Front-end)",
        outcome: "TICKETS_LISTED",
      };

    case "PREPARE_TICKET": {
      const draft = interpretation.ticketDraft;
      const title = draft?.title?.trim() || "Chamado aberto via Nexo Assist";
      const type = draft?.type === "REQ" ? "REQ" : "INC";
      const category = draft?.category ?? "OTHER";
      const priority = "MEDIUM";
      const affectedScope: TicketDraft["affectedScope"] = "SELF";

      return {
        content:
          "Entendi que você deseja abrir um chamado. Preparei um rascunho para você confirmar.",
        outcome: "TICKET_DRAFTED",
        draft: {
          title,
          description: originalMessage,
          type,
          category,
          priority,
          affectedScope,
        },
      };
    }

    case "PREPARE_TICKET_UPDATE":
      return {
        content:
          "Entendi que você deseja atualizar um chamado. Preparei a atualização para você confirmar. (Front-end exibirá o card)",
        outcome: "TICKET_UPDATE_DRAFTED",
      };

    case "TRANSFER_TO_ANALYST":
      return {
        content:
          "Entendi que você precisa de atendimento humano. Estou transferindo sua conversa para um analista do Suporte. Aguarde um momento.",
        outcome: "TRANSFERRED_TO_ANALYST",
      };
  }
}

export async function processAgentMessage({
  conversationId,
  messageId,
}: ProcessAgentMessageInput): Promise<ProcessAgentMessageResult> {
  const message = await prisma.message.findFirst({
    where: {
      id: messageId,
      conversationId,
      senderType: "EMPLOYEE",
    },
    select: {
      id: true,
      content: true,
      processingStatus: true,
      conversation: {
        select: {
          id: true,
          status: true,
          deletedAt: true,
        },
      },
    },
  });

  if (!message || !message.conversation) {
    return { status: "NOT_FOUND" };
  }

  if (
    message.conversation.deletedAt !== null ||
    message.conversation.status !== "ACTIVE"
  ) {
    return {
      status: "SKIPPED",
      reason: "CONVERSATION_NOT_ACTIVE",
    };
  }

  const claimedMessage = await prisma.message.updateMany({
    where: {
      id: messageId,
      conversationId,
      senderType: "EMPLOYEE",
      processingStatus: "PENDING",
    },
    data: {
      processingStatus: "PROCESSING",
    },
  });

  if (claimedMessage.count === 0) {
    return {
      status: "SKIPPED",
      reason: "MESSAGE_ALREADY_PROCESSED_OR_CLAIMED",
    };
  }

  try {
    const modelInterpretation = await interpretTicketMessage(message.content);
    const interpretation = orchestrateAgent(modelInterpretation);
    const agentResponse = buildAgentResponse(interpretation, message.content);

    const draftJson = agentResponse.draft
      ? JSON.stringify(agentResponse.draft)
      : null;

    const result = await prisma.$transaction(
      async (transaction) => {
        const currentConversation = await transaction.conversation.findFirst({
          where: {
            id: conversationId,
            status: "ACTIVE",
            deletedAt: null,
          },
          select: { id: true },
        });

        if (!currentConversation) {
          await transaction.message.update({
            where: { id: messageId },
            data: { processingStatus: "NOT_REQUIRED" },
          });
          return { sent: false };
        }

        const messageCount = await transaction.message.count({
          where: { conversationId },
        });

        if (messageCount >= 31) {
          await transaction.message.update({
            where: { id: messageId },
            data: { processingStatus: "FAILED" },
          });
          return { sent: false };
        }

        const createdAgentMessage = await transaction.message.create({
          data: {
            conversationId,
            senderType: "AGENT",
            senderEmployeeId: null,
            content: agentResponse.content,
            processingStatus: "NOT_REQUIRED",
          },
          select: { id: true },
        });

        await transaction.agentDecision.create({
          data: {
            conversationId,
            messageId: createdAgentMessage.id,
            intent: interpretation.intent,
            understanding: interpretation.understanding,
            action: interpretation.action,
            confidence: interpretation.confidence,
            justification: interpretation.justification,
            outcome: agentResponse.outcome,
            draftJson,
            modelVersion: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
            promptVersion: process.env.AGENT_PROMPT_VERSION ?? null,
          },
        });

        await transaction.message.update({
          where: { id: messageId },
          data: { processingStatus: "COMPLETED" },
        });

        const conversationUpdate: {
          lastMessageAt: Date;
          status?: string;
          waitingForEmployee?: boolean;
        } = {
          lastMessageAt: new Date(),
        };

        if (interpretation.action === "TRANSFER_TO_ANALYST") {
          conversationUpdate.status = "WAITING_FOR_ANALYST";
          conversationUpdate.waitingForEmployee = false;
        }

        await transaction.conversation.update({
          where: { id: conversationId },
          data: conversationUpdate,
        });

        return {
          sent: true,
          agentMessageId: createdAgentMessage.id,
        };
      },
      { isolationLevel: "Serializable" },
    );

    if (!result.sent) {
      return {
        status: "SKIPPED",
        reason: "RESPONSE_NOT_SENT",
      };
    }

    return {
      status: "PROCESSED",
      action: interpretation.action,
      trace: {
        intent: interpretation.intent,
        understanding: interpretation.understanding,
        confidence: interpretation.confidence,
        justification: interpretation.justification,
        outcome: agentResponse.outcome,
      },
      ...(agentResponse.draft ? { draft: agentResponse.draft } : {}),
    };
  } catch (error) {
    await prisma.message.updateMany({
      where: { id: messageId, processingStatus: "PROCESSING" },
      data: { processingStatus: "FAILED" },
    });
    throw error;
  }
}