import React, { createContext, useContext, useEffect, useState } from "react";

const GenderFilterContext = createContext({
  filter: "all",
  setFilter: () => {},
});

const STORAGE_KEY = "starlight.genderFilter";

export function GenderFilterProvider({ children }) {
  const [filter, setFilterState] = useState(() => {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === "male" || v === "female" || v === "all") return v;
    } catch (_) {
      // ignore localStorage access errors
    }
    return "all";
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, filter);
    } catch (_) {
      // ignore localStorage write errors
    }
  }, [filter]);

  const setFilter = (v) => {
    if (v === "all" || v === "male" || v === "female") setFilterState(v);
  };

  return (
    <GenderFilterContext.Provider value={{ filter, setFilter }}>
      {children}
    </GenderFilterContext.Provider>
  );
}

export const useGenderFilter = () => useContext(GenderFilterContext);

// Helper: apply the current gender filter to a list of celebrities.
// Items with no `gender` are visible only when filter is "all".
export function applyGenderFilter(items, filter) {
  if (!Array.isArray(items)) return items;
  if (filter === "all") return items;
  return items.filter((c) => (c?.gender || "").toLowerCase() === filter);
}
