
import React from "react";

interface AppSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function AppSearch({
  value,
  onChange,
  placeholder = "Search apps on BRITUME...",
}: AppSearchProps) {
  return (
    <div className="w-full">
      <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm focus-within:border-blue-500">
        <span className="text-xl" aria-hidden="true">⌕</span>
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label="Search applications"
          className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="text-gray-500 hover:text-gray-900"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
