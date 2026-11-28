
import React from "react";

interface AppCategoriesProps {
  selected: string;
  onSelect: (category: string) => void;
}

const categories = [
  "All",
  "Games",
  "Education",
  "Business",
  "Entertainment",
  "Productivity",
  "Lifestyle",
  "Technology",
];

export default function AppCategories({
  selected,
  onSelect,
}: AppCategoriesProps) {
  return (
    <div className="flex gap-2 overflow-x-auto py-3">
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => onSelect(category)}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${
            selected === category
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
