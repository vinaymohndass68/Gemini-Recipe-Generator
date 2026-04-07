import React, { useState, useCallback, useEffect, useRef } from 'react';
import { generateRecipe, recognizeIngredients, fileToBase64 } from './services/geminiService';
import Header from './components/Header';
import RecipeCard from './components/RecipeCard';
import LoadingIcon from './components/LoadingIcon';
import ErrorDisplay from './components/ErrorDisplay';
import { SparklesIcon } from './components/icons/SparklesIcon';
import HistorySidebar from './components/HistorySidebar';
import { HistoryItem, RecipeOptions } from './types';
import { loadHistory, saveHistory } from './services/localStorageService';
import { UploadIcon } from './components/icons/UploadIcon';
import { CameraIcon } from './components/icons/CameraIcon';
import CameraModal from './components/CameraModal';

const App: React.FC = () => {
  const [ingredients, setIngredients] = useState<string>('');
  const [options, setOptions] = useState<RecipeOptions>({
    dietary: '',
    cuisine: '',
    mealType: '',
  });
  const [recipe, setRecipe] = useState<{ text: string; imageUrl: string | null; } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingText, setLoadingText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(window.innerWidth >= 768);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const handleOptionChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    setOptions(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredients.trim()) {
      setError('Please enter some ingredients.');
      return;
    }
    
    setIsLoading(true);
    setLoadingText('Generating...');
    setError(null);
    setRecipe(null);
    
    try {
      const result = await generateRecipe(ingredients, options);
      setRecipe({ text: result.recipeText, imageUrl: result.imageUrl });

      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        ingredients,
        options,
        recipe: result.recipeText,
        imageUrl: result.imageUrl,
        timestamp: Date.now(),
      };
      setHistory(prevHistory => [newHistoryItem, ...prevHistory]);

    } catch (err) {
      console.error('Error generating recipe:', err);
      setError('Sorry, we couldn\'t generate a recipe at this time. Please try again later.');
    } finally {
      setIsLoading(false);
      setLoadingText('');
    }
  }, [ingredients, options]);

  const handleSelectHistory = (item: HistoryItem) => {
    setRecipe({ text: item.recipe, imageUrl: item.imageUrl });
    setIngredients(item.ingredients);
    setOptions(item.options);
    setError(null);
    if (window.innerWidth < 768) {
        setIsHistoryOpen(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear your recipe history? This action cannot be undone.")) {
      setHistory([]);
      setRecipe(null);
    }
  };

  const handleRecognize = async (recognizeFn: () => Promise<string>) => {
    setIsLoading(true);
    setLoadingText('Recognizing...');
    setError(null);
    try {
      const newIngredients = await recognizeFn();
      if (newIngredients) {
        setIngredients(prev => prev.trim() ? `${prev.trim()}, ${newIngredients}` : newIngredients);
      } else {
        setError("We couldn't find any ingredients in the image. Please try another one.");
      }
    } catch (err) {
      console.error('Error recognizing ingredients:', err);
      setError('Sorry, we couldn\'t analyze the image. Please try again.');
    } finally {
      setIsLoading(false);
      setLoadingText('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleRecognize(async () => {
        const base64Image = await fileToBase64(file);
        return await recognizeIngredients(base64Image, file.type);
      });
    }
    if (e.target) e.target.value = '';
  };

  const handleCapture = (base64Image: string) => {
    setIsCameraOpen(false);
    handleRecognize(async () => {
      return await recognizeIngredients(base64Image, 'image/jpeg');
    });
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <div className="flex h-screen bg-gray-50 text-gray-800 font-sans">
        <HistorySidebar
          isOpen={isHistoryOpen}
          history={history}
          onSelectItem={handleSelectHistory}
          onClose={() => setIsHistoryOpen(false)}
          onClearHistory={handleClearHistory}
        />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header onToggleHistory={() => setIsHistoryOpen(prev => !prev)} />
          <main className="flex-1 overflow-y-auto">
            <div className="container mx-auto px-4 py-8 md:py-12">
              <div className="max-w-3xl mx-auto">
                <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-100">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">What's in your kitchen?</h2>
                  <p className="text-gray-600 mb-6">Enter your ingredients, or use an image to get started.</p>
                  
                  <form onSubmit={handleSubmit}>
                    <div className="flex flex-col gap-6">
                      <textarea
                        value={ingredients}
                        onChange={(e) => setIngredients(e.target.value)}
                        placeholder="e.g., chicken breast, broccoli, cherry tomatoes, garlic..."
                        className="w-full h-32 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-shadow duration-200 resize-none text-base"
                        disabled={isLoading}
                        aria-label="Ingredients"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={handleUploadClick}
                            disabled={isLoading}
                            className="w-full flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold py-2 px-4 rounded-lg border-2 border-emerald-600 hover:bg-emerald-50 focus:outline-none focus:ring-4 focus:ring-emerald-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-gray-200 disabled:text-gray-500 disabled:border-gray-300 disabled:cursor-not-allowed"
                        >
                            <UploadIcon />
                            <span>Upload Image</span>
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept="image/*"
                        />
                        <button
                            type="button"
                            onClick={() => setIsCameraOpen(true)}
                            disabled={isLoading}
                            className="w-full flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold py-2 px-4 rounded-lg border-2 border-emerald-600 hover:bg-emerald-50 focus:outline-none focus:ring-4 focus:ring-emerald-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-gray-200 disabled:text-gray-500 disabled:border-gray-300 disabled:cursor-not-allowed"
                        >
                            <CameraIcon />
                            <span>Use Camera</span>
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label htmlFor="dietary" className="block text-sm font-medium text-gray-700 mb-1">Dietary Needs</label>
                          <select id="dietary" name="dietary" value={options.dietary} onChange={handleOptionChange} disabled={isLoading} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500">
                            <option value="">Any</option>
                            <option value="Vegetarian">Vegetarian</option>
                            <option value="Vegan">Vegan</option>
                            <option value="Gluten-Free">Gluten-Free</option>
                            <option value="Keto">Keto</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="cuisine" className="block text-sm font-medium text-gray-700 mb-1">Cuisine</label>
                          <input type="text" id="cuisine" name="cuisine" value={options.cuisine} onChange={handleOptionChange} placeholder="e.g., Italian" disabled={isLoading} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
                        </div>
                        <div>
                          <label htmlFor="mealType" className="block text-sm font-medium text-gray-700 mb-1">Meal Type</label>
                          <select id="mealType" name="mealType" value={options.mealType} onChange={handleOptionChange} disabled={isLoading} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500">
                            <option value="">Any</option>
                            <option value="Breakfast">Breakfast</option>
                            <option value="Lunch">Lunch</option>
                            <option value="Dinner">Dinner</option>
                            <option value="Snack">Snack</option>
                            <option value="Dessert">Dessert</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-gray-400 disabled:cursor-not-allowed"
                      >
                        {isLoading ? (
                          <>
                            <LoadingIcon />
                            <span>{loadingText}</span>
                          </>
                        ) : (
                          <>
                            <SparklesIcon />
                            <span>Generate Recipe</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="mt-10">
                  {error && <ErrorDisplay message={error} />}
                  {recipe && <RecipeCard text={recipe.text} imageUrl={recipe.imageUrl} />}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
      <CameraModal 
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCapture}
      />
    </>
  );
};

export default App;