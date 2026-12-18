export interface AchievementStatistics {
  entryCount: number;
  loggedDays: number;
  longestStreak: number;
  waterGoalDays: number;
  longestWaterStreak: number;
  energyGoalDays: number;
  proteinGoalDays: number;
  fiberGoalDays: number;
  supplementDays: number;
  activityCount: number;
  recipeCount: number;
  customFoodCount: number;
  scannedCount: number;
  weightCount: number;
  differentFoods: number;
  fruitAndVegetableDays: number;
}

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  description: string;
  statistic: keyof AchievementStatistics;
  target: number;
}

export const achievementGroups: { title: string; achievements: Achievement[] }[] = [
  {
    title: "Vytrvalost",
    achievements: [
      {
        id: "firstEntry",
        icon: "🌱",
        title: "První krok",
        description: "Zapiš první jídlo",
        statistic: "entryCount",
        target: 1,
      },
      {
        id: "streak3",
        icon: "🔥",
        title: "Rozjezd",
        description: "Zapisuj 3 dny v řadě",
        statistic: "longestStreak",
        target: 3,
      },
      {
        id: "streak7",
        icon: "🔥",
        title: "Celý týden",
        description: "Zapisuj 7 dní v řadě",
        statistic: "longestStreak",
        target: 7,
      },
      {
        id: "streak30",
        icon: "⚡",
        title: "Měsíční rutina",
        description: "Zapisuj 30 dní v řadě",
        statistic: "longestStreak",
        target: 30,
      },
      {
        id: "streak100",
        icon: "💯",
        title: "Stovka",
        description: "Zapisuj 100 dní v řadě",
        statistic: "longestStreak",
        target: 100,
      },
      {
        id: "streak365",
        icon: "👑",
        title: "Rok v kuse",
        description: "Zapisuj 365 dní v řadě",
        statistic: "longestStreak",
        target: 365,
      },
      {
        id: "entries100",
        icon: "📒",
        title: "Pečlivý zápisník",
        description: "Zapiš 100 položek",
        statistic: "entryCount",
        target: 100,
      },
      {
        id: "entries1000",
        icon: "📚",
        title: "Kronikář",
        description: "Zapiš 1 000 položek",
        statistic: "entryCount",
        target: 1000,
      },
    ],
  },
  {
    title: "Pitný režim",
    achievements: [
      {
        id: "water1",
        icon: "💧",
        title: "Osvěžení",
        description: "Splň denní cíl vody",
        statistic: "waterGoalDays",
        target: 1,
      },
      {
        id: "waterStreak7",
        icon: "🌊",
        title: "Vodní týden",
        description: "Splň cíl vody 7 dní v řadě",
        statistic: "longestWaterStreak",
        target: 7,
      },
      {
        id: "water50",
        icon: "🐳",
        title: "Velryba",
        description: "Splň cíl vody v 50 dnech",
        statistic: "waterGoalDays",
        target: 50,
      },
    ],
  },
  {
    title: "Vyvážené jídlo",
    achievements: [
      {
        id: "energy1",
        icon: "🎯",
        title: "Trefa",
        description: "Vejdi se do 10 % od cíle energie",
        statistic: "energyGoalDays",
        target: 1,
      },
      {
        id: "energy30",
        icon: "🏹",
        title: "Přesná muška",
        description: "Trefa do cíle energie ve 30 dnech",
        statistic: "energyGoalDays",
        target: 30,
      },
      {
        id: "protein10",
        icon: "💪",
        title: "Stavební materiál",
        description: "Splň cíl bílkovin v 10 dnech",
        statistic: "proteinGoalDays",
        target: 10,
      },
      {
        id: "fiber10",
        icon: "🌾",
        title: "Vláknina vítězí",
        description: "Splň cíl vlákniny v 10 dnech",
        statistic: "fiberGoalDays",
        target: 10,
      },
      {
        id: "greens7",
        icon: "🥦",
        title: "Pět barev",
        description: "Aspoň 400 g ovoce a zeleniny v 7 dnech",
        statistic: "fruitAndVegetableDays",
        target: 7,
      },
      {
        id: "variety50",
        icon: "🌈",
        title: "Pestrý jídelníček",
        description: "Ochutnej 50 různých potravin",
        statistic: "differentFoods",
        target: 50,
      },
    ],
  },
  {
    title: "Objevitel",
    achievements: [
      {
        id: "scan1",
        icon: "📷",
        title: "Píp!",
        description: "Přidej jídlo čárovým kódem",
        statistic: "scannedCount",
        target: 1,
      },
      {
        id: "recipe1",
        icon: "👩‍🍳",
        title: "Vlastní kuchařka",
        description: "Vytvoř první recept",
        statistic: "recipeCount",
        target: 1,
      },
      {
        id: "recipe10",
        icon: "🍲",
        title: "Šéfkuchař",
        description: "Vytvoř 10 receptů",
        statistic: "recipeCount",
        target: 10,
      },
      {
        id: "custom5",
        icon: "🧪",
        title: "Badatel",
        description: "Přidej 5 vlastních potravin",
        statistic: "customFoodCount",
        target: 5,
      },
      {
        id: "supplement7",
        icon: "💊",
        title: "Nic nezapomenu",
        description: "Odškrtni doplňky v 7 dnech",
        statistic: "supplementDays",
        target: 7,
      },
      {
        id: "activity10",
        icon: "🏃",
        title: "V pohybu",
        description: "Zapiš 10 aktivit",
        statistic: "activityCount",
        target: 10,
      },
      {
        id: "weight10",
        icon: "⚖️",
        title: "Na váze",
        description: "Zapiš váhu desetkrát",
        statistic: "weightCount",
        target: 10,
      },
    ],
  },
];

export const achievements = achievementGroups.flatMap((group) => group.achievements);
