import React from 'react';
import { HistoryItem } from '../types';
import { XIcon } from './icons/XIcon';

interface HistorySidebarProps {
  isOpen: boolean;
  history: HistoryItem[];
  onSelectItem: (item: HistoryItem) => void;
  onClose: () => void;
  onClearHistory: () => void;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ isOpen, history, onSelectItem, onClose, onClearHistory }) => {
  return (
    <>
      <div
        className={`fixed inset-0 bg-black bg-opacity-40 z-30 md:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed top-0 left-0 h-full w-80 bg-white shadow-lg z-40 transform transition-transform duration-300 ease-in-out flex flex-col
                   md:relative md:translate-x-0 md:shadow-none md:border-r md:transition-none
                   ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Recipe History"
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-bold text-gray-800">Recipe History</h2>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-800 md:hidden" aria-label="Close history">
            <XIcon />
          </button>
        </div>
        <div className="flex-grow overflow-y-auto">
          {history.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <p>Your generated recipes will appear here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {history.map(item => (
                <li key={item.id}>
                  <button
                    onClick={() => onSelectItem(item)}
                    className="w-full text-left p-4 hover:bg-emerald-50 focus:bg-emerald-100 focus:outline-none transition-colors duration-200"
                  >
                    <p className="font-semibold text-gray-800 truncate" title={item.ingredients}>
                      {item.ingredients}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(item.timestamp).toLocaleString()}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {history.length > 0 && (
          <div className="p-4 border-t">
            <button
              onClick={onClearHistory}
              className="w-full text-center text-sm text-red-600 hover:text-red-800 font-semibold p-2 rounded-md hover:bg-red-50 transition-colors"
            >
              Clear History
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

export default HistorySidebar;
