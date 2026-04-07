export type RecipeOptions = {
  dietary: string;
  cuisine: string;
  mealType: string;
};

export type HistoryItem = {
  id: string;
  ingredients: string;
  options: RecipeOptions;
  recipe: string;
  imageUrl: string | null;
  timestamp: number;
};