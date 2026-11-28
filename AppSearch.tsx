
import React from "react";

interface AppSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export default function AppSearch({
  value,
  onChange,
}: AppSearchProps) {
  return (
    <div className="w-full">
      <div className="flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-sm">
        <span className="text-xl">⌕</span>
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Search apps on BRITUME..."
          aria-label="Search apps"
          className="w-full bg-transparent text-sm text-gray-900 outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
