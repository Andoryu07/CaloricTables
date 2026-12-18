import { Chip } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { peekCreatedFood, rememberCreatedFood } from "../components/createdFood";
import { FoodAmountSheet, subjectFromFood } from "../components/FoodAmountSheet";
import { FoodPicker } from "../components/FoodPicker";
import { useMessage } from "../components/MessageContext";
import { QuickEntrySheet } from "../components/QuickEntrySheet";
import { mealForHour, mealNames } from "../data/categories";
import { database, meals, type Food, type Meal } from "../database/database";
import { useSettings } from "../database/hooks";
import { addFoodToDiary, addQuickEntry } from "../database/operations";
import { isDateText, today } from "../logic/dates";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";

interface Choice {
  food: Food;
  amount: number;
  isScanned: boolean;
}

function defaultAmount(food: Food, lastAmount?: number | null): number {
  return lastAmount ?? food.portions[0]?.amount ?? 100;
}

export function AddFoodPage() {
  const navigate = useNavigate();
  const showMessage = useMessage();
  const settings = useSettings();
  const [parameters, setParameters] = useSearchParams();
  const requestedDate = parameters.get("date");
  const date = isDateText(requestedDate) ? requestedDate : today();
  const requestedMeal = parameters.get("meal") as Meal;
  const meal = meals.includes(requestedMeal) ? requestedMeal : mealForHour(new Date().getHours());
  const [choice, setChoice] = useState<Choice | null>(() => {
    const food = peekCreatedFood();
    return food ? { food, amount: defaultAmount(food), isScanned: food.barcode !== undefined } : null;
  });
  const [isQuickOpen, setIsQuickOpen] = useState(false);

  useEffect(() => rememberCreatedFood(null), []);

  async function pick(food: Food, isScanned = false) {
    const use = await database.foodUses.get(food.id);
    setChoice({ food, amount: defaultAmount(food, use?.lastAmount), isScanned });
  }

  function added(name: string, entryId: string) {
    vibrate("medium");
    showMessage({ text: texts.addFood.added(name), onUndo: () => void database.entries.delete(entryId) });
    navigate(-1);
  }

  return (
    <>
      <div className="horizontalChips" style={{ marginBottom: 12 }}>
        {meals
          .filter((key) => key === meal || settings?.preferences.visibleMeals.includes(key))
          .map((key) => (
            <Chip
              key={key}
              label={mealNames[key]}
              color={key === meal ? "primary" : "default"}
              aria-pressed={key === meal}
              onClick={() => setParameters({ date, meal: key }, { replace: true })}
            />
          ))}
      </div>
      <FoodPicker
        onPick={(food, isScanned) => void pick(food, isScanned)}
        onQuickEntry={() => setIsQuickOpen(true)}
      />
      {choice && (
        <FoodAmountSheet
          key={choice.food.id}
          subject={subjectFromFood(choice.food)}
          initialAmount={choice.amount}
          meal={meal}
          confirmLabel={texts.food.addToDiary}
          onClose={() => setChoice(null)}
          onConfirm={async (amount, chosenMeal) => {
            const { food, isScanned } = choice;
            setChoice(null);
            added(food.name, await addFoodToDiary({ date, meal: chosenMeal, food, amount, isScanned }));
          }}
        />
      )}
      {isQuickOpen && (
        <QuickEntrySheet
          onClose={() => setIsQuickOpen(false)}
          onSave={async (name, nutrients) => {
            setIsQuickOpen(false);
            added(name, await addQuickEntry({ date, meal, name, nutrients }));
          }}
        />
      )}
    </>
  );
}
