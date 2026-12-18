import type { Food } from "../database/database";

// A food created from the search is offered right after returning to it.
let createdFood: Food | null = null;

export function rememberCreatedFood(food: Food | null) {
  createdFood = food;
}

export function peekCreatedFood(): Food | null {
  return createdFood;
}
