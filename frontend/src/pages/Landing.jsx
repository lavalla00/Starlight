import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listUpdates, allConcerts, listCelebrities, nearbyForMe } from "@/lib/api";
import { useGenderFilter, applyGenderFilter } from "@/contexts/GenderFilterContext";
import { Calendar, MapPin, ArrowUpRight, Ticket } from "lucide-react";
import AuthImage from "@/components/AuthImage";

function formatDate(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
}

export default function Landing() {
  const [updates, setUpdates] = useState([]);
  const [concerts, setConcerts] = useState([]);
  const [celebs, setCelebs] = useState([]);
  const [nearby, setNearby] = useState(null);
  const { filter: gender } = useGenderFilter();

  useEffect(() => {
    listUpdates().then(setUpdates).catch(() => {});
    allConcerts().then(setConcerts).catch(() => {});
    nearbyForMe().then(setNearby).catch(() => {});
  }, []);

  useEffect(() => {
    const params = gender === "all" ? {} : { gender };
    listCelebrities(params).then((d) => setCelebs(d.slice(0, 6))).catch(() => {});
  }, [gender]);

  // Build a set of celebrity ids matching the gender filter so we can filter
  // concerts/nearby items (which are denormalised on the server).
  const [allCelebsLookup, setAllCelebsLookup] = useState({});
  useEffect(() => {
    listCelebrities().then((all) => {
      const m = {};
      for (const c of all) m[c.id] = c;
      setAllCelebsLookup(m);
    }).catch(() => {});
  }, []);

  const passesGender = (celebId) => {
    if (gender === "all") return true;
    const c = allCelebsLookup[celebId];
    if (!c) return false;
    return (c.gender || "").toLowerCase() === gender;
  };

  const filteredConcerts = concerts.filter((c) => passesGender(c.celebrity_id));
  const filteredNearbyConcerts = (nearby?.concert_matches || []).filter((c) => passesGender(c.celebrity_id));
  const filteredNearbyArtists = applyGenderFilter(nearby?.nationality_matches || [], gender);

  const upcoming = filteredConcerts.filter((c) => new Date(c.date) >= new Date(Date.now() - 86400000)).slice(0, 20);
  const marqueeItems = upcoming.length ? [...upcoming, ...upcoming] : [];

  return (
    <div className="min-h-screen" data-testid="landing-page">
      {/* HERO */}
      <section className="relative min-h-[78vh] flex items-end overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?crop=entropy&cs=srgb&fm=jpg&w=2000&q=75')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/85 to-[#0A0A0C]/20" />
        <div className="relative z-10 max-w-[1400px] mx-auto px-6 md:px-12 pb-20 pt-32 w-full fade-up">
          <p className="overline mb-6">Volume I · Issue 26 · The Annual Directory</p>
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-8xl leading-[0.9] tracking-tight max-w-5xl">
            Celebrity, <em className="text-[#D4AF37] not-italic">in dossier form.</em>
          </h1>
          <p className="text-[#A1A1AA] mt-8 max-w-2xl text-lg font-light leading-relaxed">
            An editorial profile directory — names, biographies, career arcs,
            and the cities they visit next. Curated by moderators.
          </p>
          <div className="flex gap-4 mt-10">
            <Link to="/celebrities" className="btn-gold inline-flex items-center gap-2" data-testid="hero-browse-button">
              Browse Directory <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CONCERT MARQUEE */}
      <section className="border-y border-[#27272A] bg-[#141417]" data-testid="concert-marquee">
        <div className="flex items-stretch">
          <div className="shrink-0 flex items-center px-6 md:px-12 py-6 border-r border-[#27272A] bg-[#141417] relative z-10">
            <p className="overline whitespace-nowrap">On Tour</p>
          </div>
          <div className="flex-1 overflow-hidden py-6 min-w-0">
            {marqueeItems.length > 0 ? (
              <div className="flex animate-marquee whitespace-nowrap gap-12 pl-12">
                {marqueeItems.map((c, i) => (
                  <Link
                    key={`${c.id}-${i}`}
                    to={`/celebrities/${c.celebrity_id}`}
                    className="flex items-center gap-3 hover:text-[#D4AF37] transition-colors"
                    data-testid={`concert-marquee-item-${i}`}
                  >
                    <span className="font-serif italic text-lg text-[#F5F5DC]">{c.celebrity_name}</span>
                    <span className="text-[#D4AF37]">✦</span>
                    <span className="text-sm text-[#A1A1AA]">
                      {formatDate(c.date)} · {c.city}, {c.country}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#52525B] italic pl-12">No tour dates announced yet.</p>
            )}
          </div>
        </div>
      </section>

      {/* NEAR YOU */}
      {nearby && (nearby.address?.country || nearby.address?.city) && (
        <section className="max-w-[1400px] mx-auto px-6 md:px-12 pt-20 md:pt-32" data-testid="near-you-section">
          <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
            <div>
              <p className="overline mb-3 flex items-center gap-2">
                <MapPin className="w-3 h-3" /> Near You
              </p>
              <h2 className="font-serif text-4xl md:text-5xl text-[#F5F5DC]">
                Around <em className="text-[#D4AF37] not-italic">{nearby.address?.city || nearby.address?.country}</em>
              </h2>
            </div>
            <Link to="/profile" className="text-xs text-[#52525B] hover:text-[#D4AF37] transition-colors">
              Update location →
            </Link>
          </div>

          <div className="mb-10">
            <p className="overline mb-4">Concerts in your area</p>
            {filteredNearbyConcerts.length > 0 ? (
              <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredNearbyConcerts.slice(0, 6).map((c) => (
                  <li key={`${c.celebrity_id}-${c.id}`} className="bg-[#141417] border border-[#27272A] p-5 hover:border-[#D4AF37]/40 transition-all" data-testid="near-concert-item">
                    <Link to={`/celebrities/${c.celebrity_id}`} className="flex items-center gap-4">
                      <div className="text-center shrink-0 border-r border-[#27272A] pr-4">
                        <p className="font-serif text-3xl text-[#D4AF37] leading-none">{new Date(c.date).getDate()}</p>
                        <p className="overline text-[10px] mt-1">{new Date(c.date).toLocaleString("en-US", { month: "short" })}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="font-serif text-lg text-[#F5F5DC] truncate">{c.celebrity_name}</p>
                        <p className="text-xs text-[#A1A1AA] truncate">{c.venue} · {c.city}, {c.country}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border border-dashed border-[#27272A] p-8 text-sm text-[#A1A1AA] italic">
                No upcoming concerts in {nearby.address?.city || nearby.address?.country} yet.
              </div>
            )}
          </div>

          <div>
            <p className="overline mb-4">Artists from your country</p>
            {filteredNearbyArtists.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredNearbyArtists.slice(0, 6).map((c) => (
                  <Link key={c.id} to={`/celebrities/${c.id}`} className="group relative aspect-[3/4] overflow-hidden border border-[#27272A] hover:border-[#D4AF37]/60 transition-all" data-testid="near-artist-item">
                    <AuthImage path={c.avatar_path} fallback="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=400&h=600&fit=crop" alt={c.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/30 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <h3 className="font-serif text-base text-[#F5F5DC] leading-tight">{c.name}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-[#27272A] p-8 text-sm text-[#A1A1AA] italic">
                No artists from {nearby.address?.country} on Starlight yet.
              </div>
            )}
          </div>
        </section>
      )}

      {/* MODERATOR UPDATES — BENTO */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-12 py-20 md:py-32">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="overline mb-3">From the Editors</p>
            <h2 className="font-serif text-4xl md:text-5xl text-[#F5F5DC]">Latest Updates</h2>
          </div>
        </div>

        {updates.length === 0 ? (
          <div className="border border-dashed border-[#27272A] p-16 text-center">
            <p className="overline mb-3">Awaiting first dispatch</p>
            <p className="text-[#A1A1AA]">Moderators have not posted anything yet.</p>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
            data-testid="moderator-update-feed"
          >
            {updates.slice(0, 6).map((u, idx) => (
              <article
                key={u.id}
                className={`bg-[#141417] border border-[#27272A] p-8 hover:border-[#D4AF37]/40 transition-all duration-300 ${
                  idx === 0 ? "md:col-span-2 md:row-span-2 md:p-12" : ""
                }`}
                data-testid={`update-card-${u.id}`}
              >
                <p className="overline mb-4">{formatDate(u.created_at)}</p>
                <h3
                  className={`font-serif text-[#F5F5DC] mb-4 ${
                    idx === 0 ? "text-3xl md:text-4xl" : "text-xl"
                  }`}
                >
                  {u.title}
                </h3>
                <p className="text-[#A1A1AA] font-light leading-relaxed line-clamp-6">
                  {u.body}
                </p>
                <p className="text-xs text-[#52525B] mt-6">— {u.author_name}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FEATURED CELEBRITIES */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-12 pb-20 md:pb-32">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="overline mb-3">The Roster</p>
            <h2 className="font-serif text-4xl md:text-5xl text-[#F5F5DC]">Featured Profiles</h2>
          </div>
          <Link to="/celebrities" className="text-sm text-[#D4AF37] hover:underline">
            View all →
          </Link>
        </div>
        {celebs.length === 0 ? (
          <div className="border border-dashed border-[#27272A] p-16 text-center">
            <p className="text-[#A1A1AA]">No profiles published yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {celebs.map((c) => (
              <Link
                key={c.id}
                to={`/celebrities/${c.id}`}
                className="group relative aspect-[3/4] overflow-hidden border border-[#27272A] hover:border-[#D4AF37]/60 transition-all"
                data-testid={`featured-celeb-${c.id}`}
              >
                <AuthImage
                  path={c.avatar_path}
                  fallback="https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=400&h=600&fit=crop"
                  alt={c.name}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="overline text-[10px]">{c.category}</p>
                  <h3 className="font-serif text-lg text-[#F5F5DC] leading-tight mt-1">
                    {c.name}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
