import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { listCelebrities, compareCelebrities } from "@/lib/api";
import { useGenderFilter, applyGenderFilter } from "@/contexts/GenderFilterContext";
import { X, Plus, BarChart3, Search } from "lucide-react";
import { toast } from "sonner";

// Distinct palette (no purple/violet AI slop) — gold, magenta, cyan, burnt-orange
const PALETTE = ["#D4AF37", "#E11D74", "#22D3EE", "#F97316"];

const renderLegendLabel = (value) => (
  <span style={{ color: "#F5F5DC", fontFamily: "Playfair Display", fontStyle: "italic" }}>
    {value}
  </span>
);

export default function Compare() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialIds = useMemo(
    () => (searchParams.get("ids") || "").split(",").filter(Boolean),
    [searchParams],
  );
  const [all, setAll] = useState([]);
  const [selectedIds, setSelectedIds] = useState(initialIds);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const { filter: gender } = useGenderFilter();

  // Load all celebrities for the picker
  useEffect(() => {
    listCelebrities().then(setAll).catch(() => {});
  }, []);

  // Fetch compare data whenever selection changes
  useEffect(() => {
    // Keep URL in sync no matter how many are selected
    setSearchParams(selectedIds.length ? { ids: selectedIds.join(",") } : {}, { replace: true });
    if (selectedIds.length < 2) {
      setData(null);
      return;
    }
    setLoading(true);
    compareCelebrities(selectedIds)
      .then(setData)
      .catch((e) => toast.error(e?.response?.data?.detail || "Comparison failed"))
      .finally(() => setLoading(false));
  }, [selectedIds, setSearchParams]);

  const addCeleb = (id) => {
    if (!id) return;
    if (selectedIds.includes(id)) return;
    if (selectedIds.length >= 4) {
      toast.error("Compare up to 4 artists");
      return;
    }
    setSelectedIds([...selectedIds, id]);
  };

  const removeCeleb = (id) => setSelectedIds(selectedIds.filter((x) => x !== id));

  const availableForAdd = useMemo(() => {
    const base = applyGenderFilter(all, gender).filter((c) => !selectedIds.includes(c.id));
    const q = searchQ.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      (c.category || "").toLowerCase().includes(q) ||
      (c.headline || "").toLowerCase().includes(q)
    );
  }, [all, gender, selectedIds, searchQ]);
  const celebsForRender = data?.celebrities || [];
  const genres = data?.genres || [];
  const chart = data?.chart || [];

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-12" data-testid="compare-page">
      <div className="fade-up mb-10">
        <p className="overline mb-3 flex items-center gap-2">
          <BarChart3 className="w-3 h-3" /> Genre Compare
        </p>
        <h1 className="font-serif text-5xl md:text-6xl text-[#F5F5DC]">Side by side</h1>
        <p className="text-[#A1A1AA] mt-3 max-w-2xl">
          Pick two to four artists and see their genre profiles overlap on a single
          chart — inspired by player radar plots.
        </p>
      </div>

      {/* SELECTORS */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-10" data-testid="compare-selectors">
        {selectedIds.map((id, idx) => {
          const c = all.find((x) => x.id === id) || celebsForRender.find((x) => x.id === id);
          const color = PALETTE[idx % PALETTE.length];
          return (
            <div
              key={id}
              className="bg-[#141417] border border-[#27272A] p-4 flex items-center justify-between gap-3"
              data-testid={`compare-pick-${id}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ background: color }}
                />
                <div className="min-w-0">
                  <p className="font-serif text-[#F5F5DC] truncate">{c?.name || "…"}</p>
                  <p className="text-[10px] text-[#52525B] truncate">{c?.category || ""}</p>
                </div>
              </div>
              <button
                onClick={() => removeCeleb(id)}
                className="text-[#52525B] hover:text-red-400 shrink-0"
                aria-label={`Remove ${c?.name || ""}`}
                data-testid={`compare-remove-${id}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
        {selectedIds.length < 4 && (
          <div className="bg-[#141417] border border-dashed border-[#27272A] hover:border-[#D4AF37]/60 transition-colors flex flex-col">
            <div className="relative flex items-center border-b border-[#27272A]">
              <Search className="absolute left-3 w-3.5 h-3.5 text-[#52525B]" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={`Search artists${gender !== "all" ? ` (${gender})` : ""}…`}
                className="bg-transparent text-sm text-[#F5F5DC] pl-9 pr-3 py-3 w-full focus:outline-none placeholder:text-[#52525B]"
                data-testid="compare-search-input"
              />
            </div>
            <ul className="max-h-40 overflow-y-auto" data-testid="compare-search-results">
              {availableForAdd.length === 0 ? (
                <li className="p-3 text-xs text-[#52525B] italic">
                  {searchQ ? "No artists match your search." : "No more artists to add."}
                </li>
              ) : (
                availableForAdd.slice(0, 25).map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        addCeleb(c.id);
                        setSearchQ("");
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm text-[#A1A1AA] hover:bg-[#1A1A1E] hover:text-[#F5F5DC] transition-colors"
                      data-testid={`compare-search-result-${c.id}`}
                    >
                      <Plus className="w-3 h-3 text-[#D4AF37] shrink-0" />
                      <span className="font-serif text-[#F5F5DC] truncate">{c.name}</span>
                      <span className="text-[10px] text-[#52525B] ml-auto truncate">{c.category}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>

      {/* CHART + TABLE */}
      {selectedIds.length < 2 ? (
        <div className="border border-dashed border-[#27272A] p-16 text-center">
          <p className="overline mb-2">Pick two</p>
          <p className="text-[#A1A1AA]">Select at least two artists to compare.</p>
        </div>
      ) : loading || !data ? (
        <div className="border border-dashed border-[#27272A] p-16 text-center">
          <p className="overline">Loading comparison…</p>
        </div>
      ) : (
        <>
          {/* TABLE */}
          <div className="overflow-x-auto mb-12" data-testid="compare-table">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#27272A]">
                  <th className="text-left py-3 px-3 overline font-normal">Artist</th>
                  {genres.map((g) => (
                    <th key={g} className="text-center py-3 px-2 overline font-normal whitespace-nowrap">{g}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {celebsForRender.map((c, idx) => {
                  const color = PALETTE[idx % PALETTE.length];
                  return (
                    <tr key={c.id} className="border-b border-[#27272A]/50">
                      <td className="py-3 px-3" style={{ color }}>
                        <span className="font-serif text-lg">{c.name}</span>
                        <span className="block text-[10px] text-[#52525B] tracking-wider uppercase">{c.category}</span>
                      </td>
                      {genres.map((g) => (
                        <td key={g} className="text-center py-3 px-2 font-mono" style={{ color }}>
                          {(c.genres || {})[g] ?? 0}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* RADAR */}
          <div className="bg-[#141417] border border-[#27272A] p-4 md:p-8" data-testid="compare-radar">
            <div className="w-full" style={{ height: 560 }}>
              <ResponsiveContainer>
                <RadarChart data={chart} outerRadius="78%">
                  <PolarGrid stroke="#27272A" />
                  <PolarAngleAxis
                    dataKey="genre"
                    tick={{ fill: "#A1A1AA", fontSize: 12, fontFamily: "Outfit" }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: "#52525B", fontSize: 10 }}
                    stroke="#27272A"
                  />
                  {celebsForRender.map((c, idx) => {
                    const color = PALETTE[idx % PALETTE.length];
                    return (
                      <Radar
                        key={c.id}
                        name={c.name}
                        dataKey={c.id}
                        stroke={color}
                        fill={color}
                        fillOpacity={0.18}
                        strokeWidth={2}
                        dot
                      />
                    );
                  })}
                  <Legend
                    wrapperStyle={{ paddingTop: 16 }}
                    iconType="circle"
                    formatter={renderLegendLabel}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-[#52525B] mt-4 text-center">
              Values 0–100 represent each artist&apos;s affinity for that genre, set by moderators.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
