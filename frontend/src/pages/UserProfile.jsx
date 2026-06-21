import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { uploadFile, updateMe, myFollows } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useGenderFilter, applyGenderFilter } from "@/contexts/GenderFilterContext";
import AuthImage from "@/components/AuthImage";
import { Camera, Save, Heart, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function UserProfile() {
  const { user, refresh } = useAuth();
  const { filter: gender } = useGenderFilter();
  const [headline, setHeadline] = useState(user?.headline || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [city, setCity] = useState(user?.address?.city || "");
  const [region, setRegion] = useState(user?.address?.region || "");
  const [country, setCountry] = useState(user?.address?.country || "");
  const [saving, setSaving] = useState(false);
  const [follows, setFollows] = useState([]);

  useEffect(() => {
    myFollows().then(setFollows).catch(() => {});
  }, []);

  const visibleFollows = applyGenderFilter(follows, gender);

  if (!user) return null;

  const handleUpload = async (file, field) => {
    const data = await uploadFile(file);
    await updateMe({ [field]: data.path });
    await refresh();
    toast.success("Image updated");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateMe({
        headline,
        bio,
        address: { city, region, country },
      });
      await refresh();
      toast.success("Profile saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#0A0A0C]" data-testid="user-profile-page">
      <div className="relative h-[35vh] w-full overflow-hidden group">
        <AuthImage
          path={user.banner_path}
          fallback="https://images.unsplash.com/photo-1576514129883-2f1d47a65da6?w=2000&q=70"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/40 to-transparent" />
        <label className="absolute top-6 right-6 cursor-pointer btn-outline inline-flex items-center gap-2 text-sm" data-testid="upload-banner-button">
          <Camera className="w-4 h-4" /> Change Banner
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "banner_path")}
          />
        </label>
      </div>

      <div className="max-w-[1100px] mx-auto px-6 md:px-12">
        <div className="relative -mt-20 flex flex-col md:flex-row items-start md:items-end gap-6">
          <div className="relative group">
            <AuthImage
              path={user.avatar_path}
              fallback={user.picture || "https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=400&h=400&fit=crop"}
              alt={user.name}
              className="w-36 h-36 md:w-44 md:h-44 rounded-full object-cover border-4 border-[#0A0A0C] shadow-2xl"
              data-testid="profile-avatar"
            />
            <label className="absolute bottom-2 right-2 bg-[#D4AF37] text-[#0A0A0C] p-2 rounded-full cursor-pointer hover:bg-[#F3E5AB] transition-colors" data-testid="upload-avatar-button">
              <Camera className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "avatar_path")}
              />
            </label>
          </div>
          <div className="pb-2 md:pb-6">
            <p className="overline mb-1">Member · {user.is_admin ? "Moderator" : "Reader"}</p>
            <h1 className="font-serif text-4xl md:text-5xl text-[#F5F5DC]">{user.name}</h1>
            <p className="text-sm text-[#A1A1AA] mt-1">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-16">
          <div className="lg:col-span-8 space-y-8">
            <section>
              <label className="overline block mb-3">Headline</label>
              <input
                className="input-dark"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="A short tagline for your profile"
                data-testid="profile-headline-input"
              />
            </section>
            <section>
              <label className="overline block mb-3">About</label>
              <textarea
                className="input-dark min-h-[180px] resize-y"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell other members about yourself."
                data-testid="profile-bio-input"
              />
            </section>
            <section data-testid="profile-address-section">
              <label className="overline block mb-3 flex items-center gap-2">
                <MapPin className="w-3 h-3" /> Your Location
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input className="input-dark" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} data-testid="profile-city-input" />
                <input className="input-dark" placeholder="State / Region" value={region} onChange={(e) => setRegion(e.target.value)} data-testid="profile-region-input" />
                <input className="input-dark" placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} data-testid="profile-country-input" />
              </div>
              <p className="text-xs text-[#52525B] mt-2">Used to surface artists and concerts in your area.</p>
            </section>
            <button onClick={handleSave} disabled={saving} className="btn-gold inline-flex items-center gap-2" data-testid="profile-save-button">
              <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save Profile"}
            </button>
          </div>
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#141417] border border-[#27272A] p-6">
              <p className="overline mb-3">Editor Notes</p>
              <p className="text-sm text-[#A1A1AA] font-light leading-relaxed">
                Your profile is visible to other members. Use the banner and
                avatar to define your editorial identity.
              </p>
            </div>

            <div className="bg-[#141417] border border-[#27272A] p-6" data-testid="following-section">
              <p className="overline mb-3 flex items-center gap-2">
                <Heart className="w-3 h-3 text-[#D4AF37]" /> Following
                <span className="text-[#52525B] font-normal tracking-normal normal-case">
                  · {visibleFollows.length}
                </span>
              </p>
              {visibleFollows.length === 0 ? (
                <p className="text-sm text-[#A1A1AA] font-light">
                  {follows.length === 0 ? (
                    <>
                      You&apos;re not following anyone yet.{" "}
                      <Link to="/celebrities" className="text-[#D4AF37] hover:underline">
                        Browse the directory →
                      </Link>
                    </>
                  ) : (
                    <>No followed artists match the current gender filter.</>
                  )}
                </p>
              ) : (
                <ul className="space-y-3">
                  {visibleFollows.map((c) => (
                    <li key={c.id}>
                      <Link
                        to={`/celebrities/${c.id}`}
                        className="flex items-center gap-3 group"
                        data-testid={`following-item-${c.id}`}
                      >
                        <AuthImage
                          path={c.avatar_path}
                          fallback="https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=80&h=80&fit=crop"
                          alt={c.name}
                          className="w-10 h-10 rounded-full object-cover border border-[#27272A] group-hover:border-[#D4AF37]/60 transition-colors"
                        />
                        <div className="min-w-0">
                          <p className="font-serif text-[#F5F5DC] text-sm leading-tight truncate group-hover:text-[#D4AF37] transition-colors">
                            {c.name}
                          </p>
                          <p className="text-[10px] text-[#52525B] truncate">{c.category}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
