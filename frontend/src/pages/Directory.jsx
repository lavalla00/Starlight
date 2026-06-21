import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCelebrities } from "@/lib/api";
import { useGenderFilter } from "@/contexts/GenderFilterContext";
import { Search } from "lucide-react";
import AuthImage from "@/components/AuthImage";

const CATEGORIES = ["All", "Musician", "Actor", "Athlete", "Author", "Director", "Model", "Other"];

export default function Directory() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const { filter: gender } = useGenderFilter();

  const load = () => {
    const params = {};
    if (q) params.q = q;
    if (category !== "All") params.category = category;
    if (gender !== "all") params.gender = gender;
    listCelebrities(params).then(setItems).catch(() => {});
  };

  useEffect(load, [q, category, gender]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-12" data-testid="directory-page">
      <div className="fade-up">
        <p className="overline mb-3">Index · A — Z</p>
        <h1 className="font-serif text-5xl md:text-6xl text-[#F5F5DC]">The Directory</h1>
        <p className="text-[#A1A1AA] mt-4 max-w-2xl">
          Every profile, hand-curated. Browse by category or search by name.
        </p>
      </div>

      <div className="mt-12 mb-8 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525B]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name…"
            className="input-dark pl-12"
            data-testid="directory-search-input"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 text-sm border transition-all ${
                category === c
                  ? "border-[#D4AF37] text-[#D4AF37]"
                  : "border-[#27272A] text-[#A1A1AA] hover:border-[#52525B]"
              }`}
              data-testid={`category-filter-${c}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-[#27272A] p-16 text-center mt-12">
          <p className="overline mb-2">Empty Page</p>
          <p className="text-[#A1A1AA]">No profiles match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-8">
          {items.map((c) => (
            <Link
              key={c.id}
              to={`/celebrities/${c.id}`}
              className="group relative aspect-[3/4] overflow-hidden border border-[#27272A] hover:border-[#D4AF37]/60 transition-all duration-300 hover:-translate-y-1"
              data-testid="directory-celebrity-card"
            >
              <AuthImage
                path={c.avatar_path}
                fallback="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=400&h=600&fit=crop"
                alt={c.name}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <p className="overline text-[10px]">{c.category}</p>
                <h3 className="font-serif text-xl text-[#F5F5DC] leading-tight mt-1">
                  {c.name}
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-1">{c.headline}</p>
                <div className="flex items-center gap-3 mt-2 text-[10px] text-[#A1A1AA]">
                  <span className="text-[#D4AF37]">✦</span>
                  <span>{c.followers_count ?? 0} {(c.followers_count ?? 0) === 1 ? "follower" : "followers"}</span>
                  {c.is_following && (
                    <span className="text-[#D4AF37] tracking-wider uppercase">· Following</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
