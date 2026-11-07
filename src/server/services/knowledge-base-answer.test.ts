import { describe, expect, it } from "vitest";
import { resolveKnowledgeAnswer } from "./knowledge-base-answer";

describe("resolveKnowledgeAnswer", () => {
  it("deve retornar a orientação quando o Windows 10 for identificado", () => {
    const result = resolveKnowledgeAnswer(
      "Uso Windows 10 e não consigo conectar à VPN. Aparece erro 809.",
    );

    expect(result.status).toBe("ANSWER");

    if (result.status === "ANSWER") {
      expect(result.articleId).toBe("VPN-001");
      expect(result.content).toContain("Windows 10");
    }
  });

  it("deve solicitar esclarecimento quando a versão do Windows não for informada", () => {
    const result = resolveKnowledgeAnswer(
      "Não consigo conectar à VPN. Está aparecendo o erro 809.",
    );

    expect(result.status).toBe("NEEDS_CLARIFICATION");

    if (result.status === "NEEDS_CLARIFICATION") {
      expect(result.question).toContain("Windows 10 ou Windows 11");
    }
  });

  it("não deve recomendar o procedimento quando o funcionário utiliza Windows 11", () => {
    const result = resolveKnowledgeAnswer(
      "Uso Windows 11 e não consigo conectar à VPN. Aparece erro 809.",
    );

    expect(result.status).toBe("NOT_APPLICABLE");

    if (result.status === "NOT_APPLICABLE") {
      expect(result.message).toContain("Windows 11");
      expect(result.message).toContain("abrir um chamado");
    }
  });

  it("deve responder sobre o horário do Service Desk", () => {
    const result = resolveKnowledgeAnswer(
      "Qual é o horário de atendimento do Service Desk?",
    );

    expect(result.status).toBe("ANSWER");

    if (result.status === "ANSWER") {
      expect(result.articleId).toBe("SD-001");
      expect(result.content).toContain("8h às 18h");
    }
  });

  it("deve retornar NOT_FOUND quando não existir artigo relacionado", () => {
    const result = resolveKnowledgeAnswer(
      "Preciso trocar o mouse do meu computador.",
    );

    expect(result.status).toBe("NOT_FOUND");
  });
});