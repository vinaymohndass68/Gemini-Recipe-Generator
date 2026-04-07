import { HistoryItem } from '../types';

const HISTORY_KEY = 'gemini-recipe-history';

export const loadHistory = (): HistoryItem[] => {
  try {
    const storedHistory = localStorage.getItem(HISTORY_KEY);
    if (storedHistory) {
      const parsedHistory = JSON.parse(storedHistory);
      if (Array.isArray(parsedHistory)) {
        return parsedHistory;
      }
    }
    return [];
  } catch (error) {
    console.error("Failed to load history from localStorage", error);
    return [];
  }
};

export const saveHistory = (history: HistoryItem[]): void => {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (error) {
    console.error("Failed to save history to localStorage", error);
  }
};
