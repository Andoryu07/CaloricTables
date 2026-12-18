import { describe, expect, it } from "vitest";
import { builtInFoods } from "../data/builtInFoods";
import { burnedEnergy } from "../data/activities";
import { achievements } from "../data/achievements";
import { foodFromProduct } from "../data/openFoodFacts";
import { axisTicks } from "../components/axis";
import { defaultPreferences, defaultReminders, type DiaryEntry, type Food } from "../database/database";
import { plannedReminders, waterTimes } from "../native/reminders";
import { addDays, dayDifference, dayTitle, daysEnding, isDateText, mondayOf } from "./dates";
import { foodFromRecipe, summarizeDay } from "./diary";
import { searchFoods } from "./foodSearch";
import { countText, formatWater, numberToInput, parseNumber } from "./format";
import { canPlanWeightLoss, defaultGoals, suggestGoals, type Profile } from "./goals";
import { achievementStatistics, dayResults, goalsOn, streaksFrom } from "./history";
import { energyFromMacronutrients, scaleNutrients, sumNutrients } from "./nutrients";
import { streakOf } from "./streaks";
import { isNewerVersion } from "./version";

const profile: Profile = {
  name: "Jana",
  sex: "female",
  birthYear: 1996,
  heightCm: 168,
  weightKg: 70,
  targetWeightKg: 63,
  activity: "light",
  aim: "maintain",
  weeklyChangeKg: 0.5,
};

function entry(changes: Partial<DiaryEntry>): DiaryEntry {
  return {
    id: Math.random().toString(),
    date: "2026-12-18",
    meal: "lunch",
    foodId: "b:rohlik",
    name: "Rohlík",
    icon: "🥖",
    category: "bakery",
    unit: "g",
    amount: 100,
    nutrients: { energy: 280, proteins: 8 },
    createdAt: 0,
    ...changes,
  };
}

describe("dates", () => {
  it("moves across months and daylight saving changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(dayDifference("2026-03-28", "2026-03-30")).toBe(2);
    expect(dayDifference("2026-10-24", "2026-10-26")).toBe(2);
    expect(daysEnding("2026-03-02", 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
  });

  it("starts weeks on Monday and names days in Czech", () => {
    expect(mondayOf("2026-12-20")).toBe("2026-12-14");
    expect(dayTitle("2026-12-17", "2026-12-18")).toBe("Včera");
    expect(dayTitle("2026-12-14", "2026-12-18")).toBe("Pondělí 14. 12.");
  });

  it("refuses dates that do not exist", () => {
    expect(isDateText("2026-02-30")).toBe(false);
    expect(isDateText("nonsense")).toBe(false);
  });
});

describe("numbers", () => {
  it("reads Czech decimals", () => {
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("1 200")).toBe(1200);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("1,2,3")).toBeNull();
    expect(numberToInput(1.256)).toBe("1,26");
  });

  it("uses Czech plurals", () => {
    expect(countText(1, "den", "dny", "dní")).toBe("1 den");
    expect(countText(3, "den", "dny", "dní")).toBe("3 dny");
    expect(countText(5, "den", "dny", "dní")).toBe("5 dní");
    expect(formatWater(1500)).toBe("1,5 l");
  });
});

describe("goals", () => {
  it("follows the Mifflin-St Jeor equation", () => {
    // 10 * 70 + 6.25 * 168 - 5 * 30 - 161 = 1439, times 1.375
    expect(suggestGoals(profile, 2026).maintenance).toBe(1979);
    expect(suggestGoals(profile, 2026).goals.energy).toBe(1980);
  });

  it("lowers the energy by the chosen pace but not under the minimum", () => {
    expect(suggestGoals({ ...profile, aim: "lose" }, 2026).goals.energy).toBe(1430);
    const limited = suggestGoals({ ...profile, aim: "lose", weeklyChangeKg: 0.75 }, 2026);
    expect(limited.goals.energy).toBe(1200);
    expect(limited.isLimitedByMinimum).toBe(true);
  });

  it("never plans weight loss for minors and underweight people", () => {
    const minor: Profile = { ...profile, birthYear: 2010, aim: "lose" };
    expect(canPlanWeightLoss(minor, 2026)).toBe(false);
    expect(suggestGoals(minor, 2026).goals.energy).toBeGreaterThanOrEqual(
      suggestGoals(minor, 2026).maintenance - 10,
    );
    expect(canPlanWeightLoss({ ...profile, weightKg: 48 }, 2026)).toBe(false);
  });

  it("gives macronutrients that add up to the energy", () => {
    const { goals } = suggestGoals({ ...profile, aim: "gain" }, 2026);
    expect(Math.abs(energyFromMacronutrients({ ...goals, fiber: 0 }) - goals.energy)).toBeLessThan(10);
  });

  it("uses the goals that were valid on the day", () => {
    const records = [
      { ...defaultGoals, energy: 2200, from: "2026-12-10" },
      { ...defaultGoals, energy: 1800, from: "2026-12-01" },
    ];
    expect(goalsOn(records, "2026-12-05").energy).toBe(1800);
    expect(goalsOn(records, "2026-12-10").energy).toBe(2200);
    expect(goalsOn(records, "2026-11-01").energy).toBe(1800);
    expect(goalsOn([], "2026-11-01")).toEqual(defaultGoals);
  });
});

describe("streaks", () => {
  it("keeps the streak until today ends", () => {
    const days = ["2026-12-15", "2026-12-16", "2026-12-17"];
    expect(streakOf(days, "2026-12-18")).toEqual({ current: 3, longest: 3, isWaitingForToday: true });
    expect(streakOf([...days, "2026-12-18"], "2026-12-18").current).toBe(4);
    expect(streakOf(days, "2026-12-19").current).toBe(0);
  });

  it("finds the longest run and ignores future days", () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-10", "2026-12-30"];
    expect(streakOf(days, "2026-12-10")).toEqual({ current: 1, longest: 3, isWaitingForToday: false });
    expect(streakOf([], "2026-12-10").longest).toBe(0);
  });
});

describe("day summary", () => {
  it("adds food, supplements, drinks and activity", () => {
    const summary = summarizeDay(
      {
        entries: [
          entry({ amount: 50 }),
          entry({ unit: "serving", amount: 2, nutrients: { energy: 100 } }),
          entry({ category: "beverages", unit: "ml", amount: 250, nutrients: { energy: 0 } }),
          entry({ category: "beverages", unit: "ml", amount: 500, nutrients: { energy: 43, alcohol: 3.9 } }),
        ],
        water: [{ id: "w", date: "2026-12-18", amount: 300, createdAt: 0 }],
        activities: [
          { id: "a", date: "2026-12-18", name: "", icon: "", minutes: 30, energy: 150, createdAt: 0 },
        ],
        supplementRecords: [
          {
            id: "s",
            date: "2026-12-18",
            supplementId: "d",
            time: "08:00",
            name: "D3",
            nutrients: { vitaminD: 25 },
          },
        ],
      },
      defaultGoals,
      defaultPreferences,
    );
    expect(summary.nutrients.energy).toBeCloseTo(140 + 200 + 215);
    expect(summary.nutrients.vitaminD).toBe(25);
    expect(summary.drunkWater).toBe(550);
    expect(summary.waterFromDrinks).toBe(250);
    expect(summary.energyGoal).toBe(2150);
    expect(summary.coverage.energy).toBeCloseTo(1);
    expect(summary.coverage.proteins).toBeLessThan(0.5);
  });

  it("does not invent unknown nutrients", () => {
    expect(sumNutrients([{ energy: 1 }, { proteins: 2 }])).toEqual({ energy: 1, proteins: 2 });
    expect(scaleNutrients({ energy: 100 }, 0.5)).toEqual({ energy: 50 });
  });

  it("turns a recipe into a food by its cooked weight", () => {
    const flour = { nutrients: { energy: 350, water: 10 } } as Food;
    const food = foodFromRecipe({
      id: "1",
      name: "Placka",
      icon: "🥞",
      servings: 4,
      cookedWeight: 400,
      ingredients: [{ food: flour, amount: 200 }],
      note: "",
      updatedAt: 0,
    });
    expect(food.nutrients.energy).toBeCloseTo(175);
    expect(food.nutrients.water).toBeUndefined();
    expect(food.portions[0].amount).toBe(100);
  });
});

describe("food search", () => {
  const firstName = (query: string) => searchFoods(builtInFoods, query)[0]?.name;

  it("ignores accents and word endings", () => {
    expect(firstName("rohlik")).toBe("Rohlík");
    expect(firstName("jablka")).toBe("Jablko");
    expect(firstName("svickova s knedliky")).toBe("Svíčková s knedlíky");
    expect(firstName("banany")).toBe("Banán");
    expect(firstName("kofola")).toBe("Bylinná kolová limonáda");
    expect(firstName("vejce")).toBe("Vejce");
    expect(searchFoods(builtInFoods, "xyzxyz")).toEqual([]);
    expect(searchFoods(builtInFoods, "  ")).toEqual([]);
  });
});

describe("built-in foods", () => {
  it("have believable values", () => {
    expect(builtInFoods.length).toBeGreaterThan(400);
    for (const { name, nutrients } of builtInFoods) {
      expect(nutrients.energy, name).toBeGreaterThanOrEqual(0);
      expect(nutrients.energy, name).toBeLessThanOrEqual(905);
      const solids = (nutrients.proteins ?? 0) + (nutrients.carbohydrates ?? 0) + (nutrients.fat ?? 0);
      expect(solids, name).toBeLessThanOrEqual(101);
      expect(nutrients.sugars ?? 0, name).toBeLessThanOrEqual((nutrients.carbohydrates ?? 0) + 0.1);
      expect(nutrients.saturatedFat ?? 0, name).toBeLessThanOrEqual((nutrients.fat ?? 0) + 0.1);
    }
  });
});

describe("Open Food Facts products", () => {
  it("converts units and cleans names", () => {
    const food = foodFromProduct({
      code: "123",
      product_name_cs: "tatranky",
      brands: ["xx:opavia"],
      quantity: "47 g",
      product_quantity: "47",
      categories_tags: ["en:snacks", "en:sweet-snacks"],
      nutriments: {
        "energy-kj_100g": 2092,
        fat_100g: "27",
        "vitamin-c_100g": 0.012,
        "vitamin-d_100g": 0.000005,
        sodium_100g: 0.1,
      },
    });
    expect(food).toMatchObject({
      id: "o:123",
      name: "Tatranky",
      brand: "Opavia",
      unit: "g",
      category: "sweets",
    });
    expect(food?.nutrients.energy).toBeCloseTo(500);
    expect(food?.nutrients.vitaminC).toBeCloseTo(12);
    expect(food?.nutrients.vitaminD).toBeCloseTo(5);
    expect(food?.nutrients.salt).toBeCloseTo(0.25);
    expect(food?.portions).toEqual([{ label: "celé balení", amount: 47 }]);
  });

  it("recognizes drinks and refuses products without a name", () => {
    expect(foodFromProduct({ code: "1", product_name: "Voda", quantity: "1,5 l" })?.unit).toBe("ml");
    expect(foodFromProduct({ code: "1", product_name: "" })).toBeNull();
  });
});

describe("history and achievements", () => {
  it("counts days, streaks and goals", () => {
    const input = {
      entries: [
        entry({ date: "2026-12-16", amount: 700 }),
        entry({ date: "2026-12-17", amount: 100 }),
        entry({ date: "2026-12-18", amount: 700, isScanned: true }),
      ],
      water: [{ id: "w", date: "2026-12-17", amount: 2500, createdAt: 0 }],
      activities: [],
      supplementRecords: [],
      goals: [{ ...defaultGoals, from: "2026-12-01" }],
      preferences: defaultPreferences,
    };
    const results = dayResults(input);
    expect(streaksFrom(results, "2026-12-18").food.current).toBe(3);
    const statistics = achievementStatistics(
      input,
      results,
      { recipeCount: 0, customFoodCount: 0, weightCount: 0 },
      "2026-12-18",
    );
    expect(statistics).toMatchObject({
      entryCount: 3,
      longestStreak: 3,
      waterGoalDays: 1,
      energyGoalDays: 1,
      scannedCount: 1,
      differentFoods: 1,
    });
  });

  it("has unique achievements", () => {
    expect(new Set(achievements.map((achievement) => achievement.id)).size).toBe(achievements.length);
  });
});

describe("reminders", () => {
  const now = new Date(2026, 11, 18, 12);

  it("spreads water over the day", () => {
    expect(
      waterTimes({ ...defaultReminders, waterFrom: "09:00", waterTo: "13:30", waterEveryHours: 2 }),
    ).toEqual(["09:00", "11:00", "13:00"]);
  });

  it("plans only what is turned on and never asks for exact alarms", () => {
    expect(plannedReminders(defaultReminders, [], false, now)).toEqual([]);
    const planned = plannedReminders(
      {
        ...defaultReminders,
        isMealsEnabled: true,
        isWaterEnabled: true,
        isSupplementsEnabled: true,
        isStreakEnabled: true,
      },
      [
        {
          id: "1",
          name: "D3",
          icon: "",
          dose: "",
          times: ["08:00"],
          nutrients: {},
          isActive: true,
          createdAt: 0,
        },
        {
          id: "2",
          name: "Zinek",
          icon: "",
          dose: "",
          times: ["08:00", "20:00"],
          nutrients: {},
          isActive: true,
          createdAt: 0,
        },
      ],
      true,
      now,
    );
    expect(new Set(planned.map((notification) => notification.id)).size).toBe(planned.length);
    expect(planned.every((notification) => notification.isExactNotification === false)).toBe(true);
    expect(planned.find((notification) => notification.id === 300)?.body).toBe("D3, Zinek");
  });
});

describe("small helpers", () => {
  it("compares versions", () => {
    expect(isNewerVersion("v1.10.0", "1.9.3")).toBe(true);
    expect(isNewerVersion("v1.0.0", "1.0.0")).toBe(false);
    expect(isNewerVersion("v0.9.0", "1.0.0")).toBe(false);
  });

  it("makes round axis steps that cover the data", () => {
    expect(axisTicks(0, 2200)).toEqual([0, 1000, 2000, 3000]);
    const ticks = axisTicks(68.2, 71.9);
    expect(ticks[0]).toBeLessThanOrEqual(68.2);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(71.9);
  });

  it("counts activity without resting energy", () => {
    expect(burnedEnergy(7, 70, 60)).toBe(420);
  });
});
