import React, { useState } from "react";
import { updateMe } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { MapPin } from "lucide-react";

/**
 * AddressGate
 * Shown ONCE, blocks the UI until the user provides at least a country.
 * Displayed when user.address.country is empty/missing.
 */
export default function AddressGate() {
  const { user, refresh } = useAuth();
  const [city, setCity] = useState(user?.address?.city || "");
  const [region, setRegion] = useState(user?.address?.region || "");
  const [country, setCountry] = useState(user?.address?.country || "");
  const [saving, setSaving] = useState(false);

  const needsAddress = user && !(user.address && (user.address.country || "").trim());
  if (!needsAddress) return null;

  const submit = async (e) => {
    e?.preventDefault?.();
    if (!country.trim()) return;
    setSaving(true);
    try {
      await updateMe({ address: { city: city.trim(), region: region.trim(), country: country.trim() } });
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#0A0A0C]/95 backdrop-blur-md flex items-center justify-center p-6"
      data-testid="address-gate"
    >
      <form
        onSubmit={submit}
        className="max-w-md w-full bg-[#141417] border border-[#27272A] p-8 md:p-10"
      >
        <div className="flex items-center gap-2 mb-2">
          <MapPin className="w-4 h-4 text-[#D4AF37]" />
          <p className="overline">Welcome to Starlight</p>
        </div>
        <h2 className="font-serif text-3xl text-[#F5F5DC] mb-3">Where are you based?</h2>
        <p className="text-sm text-[#A1A1AA] mb-6 font-light leading-relaxed">
          We use this once — to surface artists and concerts in your area.
          You can update it any time from your profile.
        </p>

        <div className="space-y-3">
          <input
            className="input-dark"
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            data-testid="address-city-input"
          />
          <input
            className="input-dark"
            placeholder="State / Region (optional)"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            data-testid="address-region-input"
          />
          <input
            className="input-dark"
            placeholder="Country *"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            required
            data-testid="address-country-input"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !country.trim()}
          className="btn-gold w-full mt-6"
          data-testid="address-save-button"
        >
          {saving ? "Saving…" : "Save & continue"}
        </button>
        <p className="text-xs text-[#52525B] mt-4 text-center">
          Country is required so we can match you with local artists.
        </p>
      </form>
    </div>
  );
}
