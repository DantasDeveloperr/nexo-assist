import { describe, expect, it } from "vitest";
import { searchKnowledgeArticles } from "./knowledge-base-search";

describe("searchKnowledgeArticles", () => {
  it("deve encontrar o artigo sobre erro 809 da VPN", () => {
    const results = searchKnowledgeArticles(
      "Não consigo conectar à VPN. Está aparecendo o erro 809.",
    );

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].article.id).toBe("VPN-001");
    expect(results[0].score).toBeGreaterThan(0);
  });

  it("deve encontrar o artigo sobre horário do Service Desk", () => {
    const results = searchKnowledgeArticles(
      "Qual é o horário de atendimento do Service Desk?",
    );

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].article.id).toBe("SD-001");
  });

  it("não deve retornar artigos para assuntos não relacionados", () => {
    const results = searchKnowledgeArticles(
      "Preciso trocar o mouse do meu computador.",
    );

    expect(results).toHaveLength(0);
  });

  it("deve retornar uma lista vazia para uma consulta vazia", () => {
    expect(searchKnowledgeArticles("")).toHaveLength(0);
    expect(searchKnowledgeArticles("   ")).toHaveLength(0);
  });

  it("deve respeitar o limite de resultados solicitado", () => {
    const results = searchKnowledgeArticles(
      "VPN e horário de atendimento do Service Desk",
      1,
    );

    expect(results).toHaveLength(1);
  });

  it("deve retornar uma lista vazia quando o limite for zero", () => {
    const results = searchKnowledgeArticles("VPN", 0);

    expect(results).toHaveLength(0);
  });
});