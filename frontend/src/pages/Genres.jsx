import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { listCelebrities, listGenres } from "@/lib/api";
import { useGenderFilter, applyGenderFilter } from "@/contexts/GenderFilterContext";
import { Music } from "lucide-react";
import AuthImage from "@/components/AuthImage";

// Cover images per genre (free-use Unsplash)
const COVERS = {
  Pop: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&h=500&fit=crop",
  Rock: "https://images.unsplash.com/photo-1471478331149-c72f17e33c73?w=800&h=500&fit=crop",
  "Hip-Hop": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=500&fit=crop",
  "R&B": "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&h=500&fit=crop",
  Country: "https://images.unsplash.com/photo-1605369572399-05d8d64a0f5a?w=800&h=500&fit=crop",
  Jazz: "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800&h=500&fit=crop",
  Electronic: "https://images.unsplash.com/photo-1571266028243-d220c6a7e9e9?w=800&h=500&fit=crop",
  Classical: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&h=500&fit=crop",
};

export const slugify = (s) => s.toLowerCase().replace(/&/g, "-and-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function Genres() {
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

  // Force client-side filter too in case of cached responses
  const filteredCelebs = useMemo(() => applyGenderFilter(celebs, filter), [celebs, filter]);

  // For each genre, find the top artist (by affinity) to use as a "featured" badge
  const topByGenre = useMemo(() => {
    const map = {};
    for (const g of genres) {
      const best = [...filteredCelebs]
        .map((c) => ({ c, v: Number((c.genres || {})[g] || 0) }))
        .sort((a, b) => b.v - a.v)
        .filter((x) => x.v > 0)[0];
      map[g] = best?.c || null;
    }
    return map;
  }, [genres, filteredCelebs]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-12" data-testid="genres-page">
      <div className="fade-up">
        <p className="overline mb-3 flex items-center gap-2">
          <Music className="w-3 h-3" /> Eight Soundtracks
        </p>
        <h1 className="font-serif text-5xl md:text-6xl text-[#F5F5DC]">By Genre</h1>
        <p className="text-[#A1A1AA] mt-4 max-w-2xl">
          Pick a genre and see who shapes it. Sorted by editor-set affinity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12">
        {genres.map((g) => {
          const top = topByGenre[g];
          return (
            <Link
              key={g}
              to={`/genres/${slugify(g)}`}
              className="group relative aspect-[4/5] overflow-hidden border border-[#27272A] hover:border-[#D4AF37]/60 transition-all"
              data-testid={`genre-card-${slugify(g)}`}
            >
              <img
                src={COVERS[g]}
                alt={g}
                className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-70 group-hover:scale-105 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/60 to-[#0A0A0C]/30" />
              <div className="absolute inset-0 p-6 flex flex-col justify-between">
                <p className="overline">Genre</p>
                <div>
                  <h3 className="font-serif text-3xl md:text-4xl text-[#F5F5DC] mb-2 leading-none">
                    {g}
                  </h3>
                  {top ? (
                    <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                      <span className="text-[#D4AF37]">✦</span>
                      <span>Top: <em className="not-italic text-[#F5F5DC] font-serif">{top.name}</em></span>
                    </div>
                  ) : (
                    <p className="text-xs text-[#52525B] italic">No artists tagged yet.</p>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
