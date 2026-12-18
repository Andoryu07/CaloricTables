import type { Nutrients } from "../logic/nutrients";

export interface SupplementTemplate {
  name: string;
  icon: string;
  dose: string;
  nutrients: Nutrients;
}

/** Common products; the user checks the values against the label. */
export const supplementTemplates: SupplementTemplate[] = [
  { name: "Vitamin D3", icon: "☀️", dose: "1 kapsle (1000 IU)", nutrients: { vitaminD: 25 } },
  { name: "Vitamin C", icon: "🍊", dose: "1 tableta (500 mg)", nutrients: { vitaminC: 500 } },
  { name: "Hořčík", icon: "🧲", dose: "1 tableta (200 mg)", nutrients: { magnesium: 200 } },
  {
    name: "Omega-3",
    icon: "🐟",
    dose: "1 kapsle (1 g rybího oleje)",
    nutrients: { omega3: 0.3, fat: 1, energy: 9 },
  },
  { name: "Zinek", icon: "🛡️", dose: "1 tableta (15 mg)", nutrients: { zinc: 15 } },
  { name: "Železo", icon: "🩸", dose: "1 tableta (14 mg)", nutrients: { iron: 14 } },
  { name: "Vitamin B12", icon: "🔴", dose: "1 tableta (100 µg)", nutrients: { vitaminB12: 100 } },
  { name: "Vápník", icon: "🦴", dose: "1 tableta (500 mg)", nutrients: { calcium: 500 } },
  { name: "Kreatin", icon: "💪", dose: "5 g", nutrients: {} },
  { name: "Kolagen", icon: "✨", dose: "10 g", nutrients: { proteins: 9, energy: 36 } },
  { name: "Probiotika", icon: "🦠", dose: "1 kapsle", nutrients: {} },
  { name: "Kofein", icon: "⚡", dose: "1 tableta (100 mg)", nutrients: { caffeine: 100 } },
  {
    name: "Multivitamin",
    icon: "💊",
    dose: "1 tableta (100 % denní dávky)",
    nutrients: {
      vitaminA: 800,
      vitaminD: 5,
      vitaminE: 12,
      vitaminK: 75,
      vitaminC: 80,
      vitaminB1: 1.1,
      vitaminB2: 1.4,
      vitaminB3: 16,
      vitaminB5: 6,
      vitaminB6: 1.4,
      vitaminB7: 50,
      vitaminB9: 200,
      vitaminB12: 2.5,
      zinc: 10,
      selenium: 55,
      iodine: 150,
    },
  },
];
