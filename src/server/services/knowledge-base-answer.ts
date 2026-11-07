import { searchKnowledgeArticles } from "./knowledge-base-search";

export type KnowledgeAnswerResult =
  | {
      status: "ANSWER";
      articleId: string;
      articleTitle: string;
      content: string;
    }
  | {
      status: "NEEDS_CLARIFICATION";
      question: string;
      articleId: string;
    }
  | {
      status: "NOT_APPLICABLE";
      articleId: string;
      message: string;
    }
  | {
      status: "NOT_FOUND";
    };

function detectOperatingSystem(
  query: string,
): string | null {
  const normalizedQuery = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (/windows\s*10/.test(normalizedQuery)) {
    return "Windows 10";
  }

  if (/windows\s*11/.test(normalizedQuery)) {
    return "Windows 11";
  }

  return null;
}

export function resolveKnowledgeAnswer(
  query: string,
): KnowledgeAnswerResult {
  const results = searchKnowledgeArticles(query, 1);

  if (results.length === 0) {
    return { status: "NOT_FOUND" };
  }

  const { article } = results[0];

  const applicableOperatingSystems =
    article.applicableOperatingSystems;

  if (applicableOperatingSystems?.length) {
    const operatingSystem = detectOperatingSystem(query);

    if (!operatingSystem) {
      return {
        status: "NEEDS_CLARIFICATION",
        articleId: article.id,
        question:
          "Você utiliza Windows 10 ou Windows 11? " +
          "Preciso dessa informação para indicar o procedimento correto.",
      };
    }

    if (!applicableOperatingSystems.includes(operatingSystem)) {
      return {
        status: "NOT_APPLICABLE",
        articleId: article.id,
        message:
          `O procedimento do artigo "${article.title}" ` +
          `não se aplica ao ${operatingSystem}. ` +
          "Conforme a orientação da central de ajuda, " +
          "é necessário abrir um chamado para o Service Desk.",
      };
    }
  }

  return {
    status: "ANSWER",
    articleId: article.id,
    articleTitle: article.title,
    content: article.content,
  };
}