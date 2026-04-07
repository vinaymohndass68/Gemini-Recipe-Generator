import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { RecipeOptions } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};

export const recognizeIngredients = async (base64Image: string, mimeType: string): Promise<string> => {
  const model = 'gemini-2.5-flash';

  const imagePart = {
    inlineData: {
      data: base64Image,
      mimeType,
    },
  };

  const textPart = {
    text: "Analyze the image and identify all the food ingredients visible. List them as a comma-separated string. For example: 'tomatoes, onions, garlic'. Only return the string of ingredients. If no ingredients are recognizable, return an empty string.",
  };

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: model,
      contents: { parts: [textPart, imagePart] },
    });
    return response.text.trim();
  } catch (error) {
    console.error("Gemini ingredient recognition failed:", error);
    throw new Error("Failed to recognize ingredients from image.");
  }
};


export const generateRecipe = async (ingredients: string, options: RecipeOptions): Promise<{ recipeText: string; imageUrl: string | null; }> => {
  const textModel = 'gemini-2.5-flash';
  
  const prompt = `
    You are an expert chef specializing in creative and delicious recipes. Your task is to generate a recipe based on the provided ingredients and user preferences.

    **Criteria:**
    - **Available Ingredients:** ${ingredients}
    - **Dietary Restrictions:** ${options.dietary || 'None'}
    - **Cuisine Preference:** ${options.cuisine || 'Any'}
    - **Meal Type:** ${options.mealType || 'Any'}

    **Instructions:**
    1.  Create a unique and appealing recipe title.
    2.  Write a brief, enticing description of the dish.
    3.  List all necessary ingredients, including the ones provided. You may add a few common pantry staples (like oil, salt, pepper, water) if necessary.
    4.  Provide clear, step-by-step cooking instructions.
    5.  Include prep time, cook time, total time, and number of servings.
    6.  Optionally, add a "Chef's Tip" for variations or serving suggestions.
    7.  If the ingredients are insufficient for a coherent recipe, politely state so and suggest 2-3 key ingredients that would complete a dish.

    **Output Format (Strictly use this Markdown format):**

    # [Recipe Title]

    **Description:** [A brief, enticing description of the dish.]

    **Prep time:** [XX minutes]
    **Cook time:** [XX minutes]
    **Total time:** [XX minutes]
    **Servings:** [X]

    ## Ingredients
    * [Quantity] [Unit] [Ingredient Name]
    * [Quantity] [Unit] [Ingredient Name]
    * ...

    ## Instructions
    1. [First step of instructions]
    2. [Second step of instructions]
    3. ...

    **Chef's Tip:** [An optional helpful tip or variation.]
    `;

  try {
    const textResponse = await ai.models.generateContent({
      model: textModel,
      contents: prompt,
    });
    const recipeText = textResponse.text;

    // Extract title from markdown to use in the image prompt
    const titleMatch = recipeText.match(/^#\s*(.*)/);
    const title = titleMatch ? titleMatch[1] : 'Generated Dish';

    try {
      const imagePrompt = `A delicious, professionally photographed plate of "${title}", hyper-realistic, vibrant colors, ready to serve on a clean, modern plate with a soft-focus background.`;
      
      const imageResponse = await ai.models.generateImages({
          model: 'imagen-4.0-generate-001',
          prompt: imagePrompt,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '4:3',
          },
      });
  
      const base64ImageBytes: string = imageResponse.generatedImages[0].image.imageBytes;
      const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
      return { recipeText, imageUrl };

    } catch (imageError) {
      console.error("Gemini image generation failed:", imageError);
      // Return recipe text even if image generation fails
      return { recipeText, imageUrl: null };
    }

  } catch (error) {
    console.error("Gemini API call failed:", error);
    throw new Error("Failed to generate recipe from Gemini API.");
  }
};