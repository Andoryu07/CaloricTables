export interface ActivityKind {
  name: string;
  icon: string;
  /** Metabolic equivalent: energy in kcal per kilogram and hour. */
  equivalent: number;
}

// Rounded values from the Compendium of Physical Activities.
export const activityKinds: ActivityKind[] = [
  { name: "Chůze", icon: "🚶", equivalent: 3.5 },
  { name: "Rychlá chůze", icon: "🚶", equivalent: 4.8 },
  { name: "Turistika", icon: "🥾", equivalent: 6 },
  { name: "Běh lehký (8 km/h)", icon: "🏃", equivalent: 8.3 },
  { name: "Běh rychlý (11 km/h)", icon: "🏃", equivalent: 11 },
  { name: "Kolo rekreačně", icon: "🚴", equivalent: 6.8 },
  { name: "Kolo rychle", icon: "🚴", equivalent: 10 },
  { name: "Rotoped", icon: "🚴", equivalent: 7 },
  { name: "Posilování", icon: "🏋️", equivalent: 5 },
  { name: "Kruhový trénink", icon: "🤸", equivalent: 7.5 },
  { name: "Plavání", icon: "🏊", equivalent: 6 },
  { name: "Jóga", icon: "🧘", equivalent: 2.5 },
  { name: "Pilates", icon: "🧘", equivalent: 3 },
  { name: "Tanec", icon: "💃", equivalent: 5 },
  { name: "Fotbal", icon: "⚽", equivalent: 7 },
  { name: "Florbal", icon: "🏑", equivalent: 8 },
  { name: "Hokej", icon: "🏒", equivalent: 8 },
  { name: "Basketbal", icon: "🏀", equivalent: 6.5 },
  { name: "Volejbal", icon: "🏐", equivalent: 4 },
  { name: "Tenis", icon: "🎾", equivalent: 7.3 },
  { name: "Badminton", icon: "🏸", equivalent: 5.5 },
  { name: "Stolní tenis", icon: "🏓", equivalent: 4 },
  { name: "Lezení", icon: "🧗", equivalent: 5.8 },
  { name: "Lyžování sjezdové", icon: "⛷️", equivalent: 5.3 },
  { name: "Běžky", icon: "⛷️", equivalent: 9 },
  { name: "Bruslení", icon: "⛸️", equivalent: 7 },
  { name: "Bojové sporty", icon: "🥋", equivalent: 8 },
  { name: "Švihadlo", icon: "🤾", equivalent: 11 },
  { name: "Úklid domácnosti", icon: "🧹", equivalent: 3.3 },
  { name: "Práce na zahradě", icon: "🌳", equivalent: 4 },
];

/** Energy above resting, because resting energy is already part of the daily goal. */
export function burnedEnergy(equivalent: number, weightKg: number, minutes: number): number {
  return Math.round((Math.max(equivalent - 1, 0) * weightKg * minutes) / 60);
}
