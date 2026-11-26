export const categories = [
  ["topwear", "Topwear"],
  ["bottomwear", "Bottomwear"],
  ["one_piece", "One piece"],
  ["ethnic_saree", "Saree"],
  ["ethnic_blouse", "Blouse"],
  ["ethnic_kurta", "Kurta"],
  ["ethnic_lehenga", "Lehenga"],
  ["ethnic_dupatta", "Dupatta"],
  ["outerwear", "Outerwear"],
  ["footwear", "Footwear"],
  ["accessory", "Accessory"],
] as const;

export type Category = (typeof categories)[number][0];

export type ItemInput = {
  name: string;
  category: Category;
  color: string | null;
  fabric: string | null;
  occasion: string | null;
  price_paise: number | null;
};

export type ClothingItem = ItemInput & {
  id: string;
  created_at: string;
  updated_at: string;
};
