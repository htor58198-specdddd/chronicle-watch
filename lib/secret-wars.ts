import { catalog } from "./catalog";

// A single editorial, spoiler-free preparation order, not an official Marvel chronology.
export const secretWarsRoute = [
  ["iron-man", "Avengers döneminin başlangıcı"],
  ["avengers", "Takımın kökeni"],
  ["civil-war", "Avengers'ın bölünmesi"],
  ["infinity-war", "Multiverse Saga öncesi dönüm noktası"],
  ["endgame", "Zaman yolculuğu ve yeni dönem"],
  ["loki-s1", "TVA ve zaman çizgileri"],
  ["loki-s2", "Çoklu evrenin temelleri"],
  ["wandavision-s1", "Wanda'nın yolculuğu"],
  ["no-way-home", "Evrenler arası bağlantılar"],
  ["multiverse-madness", "Incursion kavramı ve varyantlar"],
  ["fantastic-four-2005", "Fantastic Four'un alternatif sinema evreni"],
  ["silver-surfer", "Alternatif Fantastic Four yolculuğu"],
  ["xmen", "X-Men evrenini tanı"],
  ["x2", "X-Men'in devam eden hikâyesi"],
  ["xmen-last-stand", "Orijinal X-Men üçlemesinin sonu"],
  ["days-future-past", "Alternatif gelecek ve zaman çizgileri"],
  ["logan", "Wolverine'in alternatif hikâyesi"],
  ["deadpool-wolverine", "TVA ve farklı evrenler"],
  ["quantumania", "Kuantum alemi ve varyantlar"],
  ["the-marvels", "Evrenler arası geçişler"],
  ["brave-new-world", "Yeni Captain America dönemi"],
  ["thunderbolts", "Yeni takım dinamikleri"],
  ["fantastic-four-first-steps", "Yeni Fantastic Four ekibi"],
  ["brand-new-day", "Peter Parker'ın yeni dönemi"],
  ["avengers-doomsday", "Secret Wars öncesindeki Avengers filmi"],
  ["avengers-secret-wars", "Yolculuğun hedefi"],
] as const;

const catalogById = new Map(catalog.map((item) => [item.id, item]));
export const secretWarsItems = secretWarsRoute.map(([id, reason]) => {
  const item = catalogById.get(id);
  if (!item) throw new Error(`Unknown route content: ${id}`);
  return { item, reason };
});
