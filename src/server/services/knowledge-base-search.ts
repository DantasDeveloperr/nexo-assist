import {
  knowledgeArticles,
  type KnowledgeArticle,
} from "../knowledge-base/articles";

export interface KnowledgeSearchResult {
  article: KnowledgeArticle;
  score: number;
  matchedKeywords: string[];
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value: string): Set<string> {
  return new Set(
    normalizeText(value)
      .split(" ")
      .filter((token) => token.length > 1),
  );
}

function calculateRelevance(
  query: string,
  article: KnowledgeArticle,
): KnowledgeSearchResult {
  const normalizedQuery = normalizeText(query);
  const queryTokens = tokenize(query);

  let score = 0;
  const matchedKeywords: string[] = [];

  for (const keyword of article.keywords) {
    const normalizedKeyword = normalizeText(keyword);

    if (normalizedQuery.includes(normalizedKeyword)) {
      score += 3;
      matchedKeywords.push(keyword);
      continue;
    }

    const keywordTokens = tokenize(keyword);

    const matchedTokens = [...keywordTokens].filter((token) =>
      queryTokens.has(token),
    );

    if (matchedTokens.length > 0) {
      score += matchedTokens.length;
      matchedKeywords.push(keyword);
    }
  }

  return {
    article,
    score,
    matchedKeywords,
  };
}

export function searchKnowledgeArticles(
  query: string,
  limit = 3,
): KnowledgeSearchResult[] {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery || limit <= 0) {
    return [];
  }

  return knowledgeArticles
    .map((article) => calculateRelevance(query, article))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}