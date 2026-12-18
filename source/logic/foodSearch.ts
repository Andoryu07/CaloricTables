import type { Food } from "../database/database";

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();
}

interface IndexedFood {
  food: Food;
  name: string;
  words: string[];
}

const indexCache = new WeakMap<Food, IndexedFood>();

function indexed(food: Food): IndexedFood {
  let entry = indexCache.get(food);
  if (!entry) {
    const name = normalizeText(food.name);
    const words = normalizeText(`${food.name} ${food.brand ?? ""} ${food.searchWords ?? ""}`).split(" ");
    entry = { food, name, words };
    indexCache.set(food, entry);
  }
  return entry;
}

/** Czech words change their endings, so longer words also match without the last letter. */
function tokenScore(token: string, word: string): number {
  if (word === token) {
    return 4;
  }
  if (word.startsWith(token)) {
    return 3;
  }
  if (token.length >= 5 && word.startsWith(token.slice(0, -1))) {
    return 2;
  }
  if (token.length >= 7 && word.startsWith(token.slice(0, -2))) {
    return 1;
  }
  return 0;
}

export function searchFoods(
  foods: Food[],
  query: string,
  boost: (food: Food) => number = () => 0,
  limit = 60,
): Food[] {
  const normalized = normalizeText(query);
  if (!normalized) {
    return [];
  }
  const tokens = normalized.split(" ");
  const results: { food: Food; score: number }[] = [];
  for (const candidate of foods) {
    const { food, name, words } = indexed(candidate);
    let score = 0;
    for (const token of tokens) {
      const best = Math.max(...words.map((word) => tokenScore(token, word)));
      if (best === 0) {
        score = 0;
        break;
      }
      score += best;
    }
    if (score > 0) {
      const startBonus = name === normalized ? 6 : name.startsWith(normalized) ? 3 : 0;
      results.push({ food, score: score + startBonus - name.length / 40 + boost(food) });
    }
  }
  return results
    .sort((first, second) => second.score - first.score)
    .slice(0, limit)
    .map((result) => result.food);
}
