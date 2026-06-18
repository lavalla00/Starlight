import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCelebrity, followCelebrity, unfollowCelebrity } from "@/lib/api";
import AuthImage from "@/components/AuthImage";
import { Calendar, MapPin, Award, BookOpen, Film, Ticket, Globe, Cake, Heart, Users } from "lucide-react";
import { toast } from "sonner";

function fmtDate(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
}

export default function CelebrityProfile() {
  const { id } = useParams();
  const [celeb, setCeleb] = useState(null);
  const [error, setError] = useState(null);
  const [followBusy, setFollowBusy] = useState(false);

  useEffect(() => {
    getCelebrity(id).then(setCeleb).catch((e) => setError(e?.response?.data?.detail || "Not found"));
  }, [id]);

  const toggleFollow = async () => {
    if (!celeb || followBusy) return;
    setFollowBusy(true);
    try {
      const res = celeb.is_following
        ? await unfollowCelebrity(celeb.id)
        : await followCelebrity(celeb.id);
      setCeleb((c) => ({ ...c, is_following: res.is_following, followers_count: res.followers_count }));
      toast.success(res.is_following ? `Following ${celeb.name}` : `Unfollowed ${celeb.name}`);
    } catch (e) {
      toast.error("Could not update follow status");
    } finally {
      setFollowBusy(false);
    }
  };

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-32 text-center">
        <p className="overline mb-2">404</p>
        <h1 className="font-serif text-4xl">Profile not found</h1>
        <Link to="/celebrities" className="btn-outline mt-8 inline-block">Back to Directory</Link>
      </div>
    );
  }
  if (!celeb) {
    return <div className="min-h-[60vh] flex items-center justify-center"><p className="overline">Loading…</p></div>;
  }

  const upcoming = (celeb.concerts || []).filter((c) => new Date(c.date) >= new Date(Date.now() - 86400000))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="bg-[#0A0A0C]" data-testid="celebrity-profile-page">
      {/* BANNER */}
      <div className="relative h-[40vh] md:h-[55vh] w-full overflow-hidden">
        <AuthImage
          path={celeb.banner_path}
          fallback="https://images.unsplash.com/photo-1576514129883-2f1d47a65da6?w=2000&q=70"
          alt={`${celeb.name} banner`}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/40 to-transparent" />
      </div>

      {/* HEADER */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-12">
        <div className="relative -mt-20 md:-mt-32 flex flex-col md:flex-row items-start md:items-end gap-6 md:gap-8">
          <AuthImage
            path={celeb.avatar_path}
            fallback="https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=400&h=400&fit=crop"
            alt={celeb.name}
            className="w-36 h-36 md:w-56 md:h-56 rounded-full object-cover border-4 border-[#0A0A0C] shadow-2xl"
            data-testid="celebrity-avatar"
          />
          <div className="pb-2 md:pb-6 flex-1">
            <p className="overline mb-2">{celeb.category}</p>
            <h1 className="font-serif text-4xl md:text-6xl text-[#F5F5DC] leading-none" data-testid="celebrity-name">
              {celeb.name}
            </h1>
            <p className="text-lg text-[#A1A1AA] mt-3 italic font-light max-w-2xl">{celeb.headline}</p>
            <div className="flex flex-wrap items-center gap-4 mt-5">
              <button
                onClick={toggleFollow}
                disabled={followBusy}
                className={
                  celeb.is_following
                    ? "btn-outline inline-flex items-center gap-2"
                    : "btn-gold inline-flex items-center gap-2"
                }
                data-testid="follow-button"
                aria-pressed={celeb.is_following}
              >
                <Heart className={`w-4 h-4 ${celeb.is_following ? "fill-current" : ""}`} />
                {celeb.is_following ? "Following" : "Follow"}
              </button>
              <span className="inline-flex items-center gap-2 text-sm text-[#A1A1AA]" data-testid="followers-count">
                <Users className="w-4 h-4 text-[#D4AF37]" />
                <span className="font-serif text-lg text-[#F5F5DC]">{celeb.followers_count ?? 0}</span>
                {(celeb.followers_count ?? 0) === 1 ? "follower" : "followers"}
              </span>
            </div>
          </div>
        </div>

        {/* BODY GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-16">
          {/* MAIN */}
          <div className="lg:col-span-8 space-y-14">
            {celeb.biography && (
              <section data-testid="section-bio">
                <p className="overline mb-3">Biography</p>
                <div className="gold-divider" />
                <p className="dropcap text-[#F5F5DC] leading-relaxed text-lg font-light first-line:tracking-wider">
                  {celeb.biography}
                </p>
              </section>
            )}

            {celeb.career?.length > 0 && (
              <section data-testid="section-career">
                <p className="overline mb-3">Career Highlights</p>
                <div className="gold-divider" />
                <ol className="space-y-6 mt-6">
                  {celeb.career.map((item, idx) => (
                    <li key={idx} className="flex gap-6 border-l-2 border-[#27272A] pl-6 hover:border-[#D4AF37] transition-colors">
                      <div className="shrink-0 w-20">
                        <span className="font-serif text-2xl text-[#D4AF37]">{item.year || "—"}</span>
                      </div>
                      <div>
                        <h4 className="font-serif text-xl text-[#F5F5DC]">{item.title}</h4>
                        {item.description && (
                          <p className="text-sm text-[#A1A1AA] mt-1 font-light">{item.description}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {celeb.works?.length > 0 && (
              <section data-testid="section-works">
                <p className="overline mb-3">Selected Works</p>
                <div className="gold-divider" />
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
                  {celeb.works.map((w, idx) => (
                    <div key={idx} className="bg-[#141417] border border-[#27272A] p-4 hover:border-[#D4AF37]/40 transition-colors">
                      <p className="overline text-[10px]">{w.year || "—"}</p>
                      <h4 className="font-serif text-lg text-[#F5F5DC] mt-2">{w.title}</h4>
                      {w.type && <p className="text-xs text-[#A1A1AA] mt-1">{w.type}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section data-testid="section-concerts">
              <p className="overline mb-3">Upcoming Concerts</p>
              <div className="gold-divider" />
              {upcoming.length === 0 ? (
                <p className="text-sm text-[#A1A1AA] mt-4 italic">No upcoming concerts listed.</p>
              ) : (
                <ul className="space-y-3 mt-6">
                  {upcoming.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-[#141417] border border-[#27272A] hover:border-[#D4AF37]/40 transition-all"
                      data-testid="concert-date-item"
                    >
                      <div className="flex items-center gap-5">
                        <div className="text-center shrink-0 border-r border-[#27272A] pr-5">
                          <p className="font-serif text-3xl text-[#D4AF37] leading-none">
                            {new Date(c.date).getDate()}
                          </p>
                          <p className="overline text-[10px] mt-1">
                            {new Date(c.date).toLocaleString("en-US", { month: "short" })}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-serif text-xl text-[#F5F5DC]">{c.venue}</h4>
                          <p className="text-sm text-[#A1A1AA] flex items-center gap-2 mt-1">
                            <MapPin className="w-3 h-3" /> {c.city}, {c.country}
                          </p>
                        </div>
                      </div>
                      {c.ticket_url && (
                        <a
                          href={c.ticket_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-outline inline-flex items-center gap-2 self-start md:self-auto"
                        >
                          <Ticket className="w-4 h-4" /> Tickets
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* SIDEBAR */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#141417] border border-[#27272A] p-6">
              <p className="overline mb-4">Vital Statistics</p>
              <dl className="space-y-3 text-sm">
                {celeb.born && (
                  <div className="flex items-start gap-3">
                    <Cake className="w-4 h-4 text-[#D4AF37] mt-0.5" />
                    <div>
                      <dt className="text-[#52525B] text-xs">Born</dt>
                      <dd className="text-[#F5F5DC]">{celeb.born}</dd>
                    </div>
                  </div>
                )}
                {celeb.nationality && (
                  <div className="flex items-start gap-3">
                    <Globe className="w-4 h-4 text-[#D4AF37] mt-0.5" />
                    <div>
                      <dt className="text-[#52525B] text-xs">Nationality</dt>
                      <dd className="text-[#F5F5DC]">{celeb.nationality}</dd>
                    </div>
                  </div>
                )}
                {celeb.debut_year && (
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-[#D4AF37] mt-0.5" />
                    <div>
                      <dt className="text-[#52525B] text-xs">Debut</dt>
                      <dd className="text-[#F5F5DC]">{celeb.debut_year}</dd>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <BookOpen className="w-4 h-4 text-[#D4AF37] mt-0.5" />
                  <div>
                    <dt className="text-[#52525B] text-xs">Category</dt>
                    <dd className="text-[#F5F5DC]">{celeb.category}</dd>
                  </div>
                </div>
              </dl>
            </div>

            {celeb.awards?.length > 0 && (
              <div className="bg-[#141417] border border-[#27272A] p-6">
                <p className="overline mb-4 flex items-center gap-2">
                  <Award className="w-3 h-3" /> Honours & Awards
                </p>
                <ul className="space-y-2">
                  {celeb.awards.map((a, idx) => (
                    <li key={idx} className="text-sm text-[#F5F5DC] flex gap-3">
                      <span className="text-[#D4AF37]">✦</span>
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
