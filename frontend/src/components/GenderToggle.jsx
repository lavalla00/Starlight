import React from "react";
import { useGenderFilter } from "@/contexts/GenderFilterContext";

const OPTIONS = [
  { value: "all", label: "All" },
  { value: "female", label: "Women" },
  { value: "male", label: "Men" },
];

export default function GenderToggle() {
  const { filter, setFilter } = useGenderFilter();
  return (
    <div
      className="inline-flex border border-[#27272A] bg-[#141417] overflow-hidden"
      role="radiogroup"
      aria-label="Filter artists by gender"
      data-testid="gender-toggle"
    >
      {OPTIONS.map((opt) => {
        const active = filter === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setFilter(opt.value)}
            className={`px-3 py-1.5 text-xs tracking-wider uppercase transition-colors ${
              active
                ? "bg-[#D4AF37] text-[#0A0A0C] font-medium"
                : "text-[#A1A1AA] hover:text-[#F5F5DC]"
            }`}
            data-testid={`gender-toggle-${opt.value}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
