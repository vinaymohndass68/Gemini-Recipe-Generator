import React from 'react';
import { ChefHatIcon } from './icons/ChefHatIcon';
import { HistoryIcon } from './icons/HistoryIcon';

interface HeaderProps {
    onToggleHistory: () => void;
}

const Header: React.FC<HeaderProps> = ({ onToggleHistory }) => {
  return (
    <header className="bg-white shadow-sm sticky top-0 z-20 border-b">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
            <ChefHatIcon />
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 tracking-tight">
              Gemini Recipe Generator
            </h1>
        </div>
        <button 
            onClick={onToggleHistory} 
            className="p-2 rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
            aria-label="Toggle recipe history"
        >
            <HistoryIcon />
        </button>
      </div>
    </header>
  );
};

export default Header;
