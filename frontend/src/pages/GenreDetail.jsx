import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { listCelebrities, listGenres } from "@/lib/api";
import { useGenderFilter, applyGenderFilter } from "@/contexts/GenderFilterContext";
import { slugify } from "@/pages/Genres";
import AuthImage from "@/components/AuthImage";
import { ChevronLeft } from "lucide-react";

export default function GenreDetail() {
  const { slug } = useParams();
  const { filter } = useGenderFilter();
  const [genres, setGenres] = useState([]);
  const [celebs, setCelebs] = useState([]);

  useEffect(() => {
    listGenres().then(setGenres).catch(() => {});
  }, []);

  useEffect(() => {
    const params = filter === "all" ? {} : { gender: filter };
    listCelebrities(params).then(setCelebs).catch(() => {});
  }, [filter]);

  const genre = useMemo(() => genres.find((g) => slugify(g) === slug), [genres, slug]);

  const ranked = useMemo(() => {
    if (!genre) return [];
    return applyGenderFilter(celebs, filter)
      .map((c) => ({ c, v: Number((c.genres || {})[genre] || 0) }))
      .filter((x) => x.v > 0)
      .sort((a, b) => b.v - a.v);
  }, [celebs, genre, filter]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-12" data-testid="genre-detail-page">
      <Link to="/genres" className="inline-flex items-center gap-2 text-xs text-[#52525B] hover:text-[#D4AF37] transition-colors mb-6">
        <ChevronLeft className="w-3 h-3" /> All genres
      </Link>

      <div className="fade-up">
        <p className="overline mb-3">Genre</p>
        <h1 className="font-serif text-5xl md:text-6xl text-[#F5F5DC]">{genre || "…"}</h1>
        <p className="text-[#A1A1AA] mt-4 max-w-2xl">
          Artists ranked by editorial affinity for this genre.
        </p>
      </div>

      {ranked.length === 0 ? (
        <div className="border border-dashed border-[#27272A] p-16 text-center mt-12">
          <p className="overline mb-2">Empty Page</p>
          <p className="text-[#A1A1AA]">
            No artists have a {genre || "this genre"} affinity above 0 yet.
          </p>
        </div>
      ) : (
        <ul className="mt-12 space-y-2" data-testid="genre-ranking">
          {ranked.map(({ c, v }, idx) => (
            <li key={c.id} data-testid={`genre-rank-${c.id}`}>
              <Link
                to={`/celebrities/${c.id}`}
                className="flex items-center gap-5 bg-[#141417] border border-[#27272A] p-4 hover:border-[#D4AF37]/40 transition-all"
              >
                <span className="font-serif text-3xl text-[#D4AF37] w-12 text-center shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <AuthImage
                  path={c.avatar_path}
                  fallback="https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=80&h=80&fit=crop"
                  alt={c.name}
                  className="w-14 h-14 rounded-full object-cover border border-[#27272A]"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-serif text-xl text-[#F5F5DC] truncate">{c.name}</h3>
                  <p className="text-xs text-[#A1A1AA] truncate">{c.headline}</p>
                </div>
                {/* affinity bar */}
                <div className="hidden md:flex items-center gap-3 shrink-0 w-56">
                  <div className="flex-1 h-1 bg-[#27272A] overflow-hidden">
                    <div
                      className="h-full bg-[#D4AF37]"
                      style={{ width: `${v}%` }}
                    />
                  </div>
                  <span className="font-mono text-[#D4AF37] text-sm w-10 text-right">{v}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
