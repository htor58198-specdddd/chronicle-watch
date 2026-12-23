export const tierNames = ["S", "A", "B", "C", "D"] as const;
export type Tier = typeof tierNames[number];
export type Rankings = Record<string, Tier>;
export function isTier(value: unknown): value is Tier {
  return tierNames.includes(value as Tier);
}
export const tierColors: Record<Tier, string> = { S: "#ef9b9d", A: "#f2bc92", B: "#e9d696", C: "#95cfb2", D: "#99b8ea" };
export const tierLabels: Record<Tier, string> = { S: "Efsane", A: "Çok iyi", B: "İyi", C: "Ortalama", D: "Zayıf" };
