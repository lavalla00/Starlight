import React, { useEffect, useState } from "react";
import {
  listCelebrities,
  createCelebrity,
  updateCelebrity,
  deleteCelebrity,
  addConcert,
  updateConcert,
  deleteConcert,
  listUpdates,
  createUpdate,
  deleteUpdate,
  uploadFile,
} from "@/lib/api";
import AuthImage from "@/components/AuthImage";
import { Trash2, Plus, Edit3, Image as ImageIcon, Calendar } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["Musician", "Actor", "Athlete", "Author", "Director", "Model", "Other"];
const GENRES = ["Pop", "Rock", "Hip-Hop", "R&B", "Country", "Jazz", "Electronic", "Classical"];

function CelebrityForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    headline: initial?.headline || "",
    category: initial?.category || "Musician",
    gender: initial?.gender || "",
    nationality: initial?.nationality || "",
    born: initial?.born || "",
    debut_year: initial?.debut_year || "",
    biography: initial?.biography || "",
    avatar_path: initial?.avatar_path || null,
    banner_path: initial?.banner_path || null,
    awards: initial?.awards || [],
    works: initial?.works || [],
    career: initial?.career || [],
    genres: initial?.genres || {},
  });
  const [awardInput, setAwardInput] = useState("");
  const [workInput, setWorkInput] = useState({ title: "", year: "", type: "" });
  const [careerInput, setCareerInput] = useState({ title: "", year: "", description: "" });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleImage = async (file, field) => {
    const d = await uploadFile(file);
    set(field, d.path);
    toast.success("Uploaded");
  };

  const submit = async () => {
    if (!form.name || !form.headline) {
      toast.error("Name and headline are required");
      return;
    }
    setSaving(true);
    try {
      if (initial?.id) {
        await updateCelebrity(initial.id, form);
        toast.success("Profile updated");
      } else {
        await createCelebrity(form);
        toast.success("Profile created");
      }
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-sm overflow-y-auto" data-testid="celebrity-form-modal">
      <div className="max-w-3xl mx-auto p-6 md:p-12 my-12 bg-[#141417] border border-[#27272A]">
        <div className="flex justify-between items-start mb-8">
          <div>
            <p className="overline mb-2">{initial ? "Edit" : "New"} Profile</p>
            <h2 className="font-serif text-3xl text-[#F5F5DC]">
              {initial ? `Edit ${initial.name}` : "Create celebrity profile"}
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost text-xl" data-testid="close-form-button">✕</button>
        </div>

        <div className="space-y-6">
          {/* Image uploads */}
          <div className="grid grid-cols-2 gap-4">
            <label className="cursor-pointer">
              <p className="overline mb-2">Avatar</p>
              <div className="aspect-square bg-[#1A1A1E] border border-[#27272A] hover:border-[#D4AF37] overflow-hidden relative">
                {form.avatar_path ? (
                  <AuthImage path={form.avatar_path} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full text-[#52525B]">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0], "avatar_path")} data-testid="celeb-avatar-upload" />
            </label>
            <label className="cursor-pointer">
              <p className="overline mb-2">Banner</p>
              <div className="aspect-square bg-[#1A1A1E] border border-[#27272A] hover:border-[#D4AF37] overflow-hidden relative">
                {form.banner_path ? (
                  <AuthImage path={form.banner_path} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full text-[#52525B]">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0], "banner_path")} data-testid="celeb-banner-upload" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="overline mb-2">Name *</p>
              <input className="input-dark" value={form.name} onChange={(e) => set("name", e.target.value)} data-testid="celeb-name-input" />
            </div>
            <div>
              <p className="overline mb-2">Category</p>
              <select className="input-dark" value={form.category} onChange={(e) => set("category", e.target.value)} data-testid="celeb-category-select">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <p className="overline mb-2">Gender</p>
            <select
              className="input-dark"
              value={form.gender}
              onChange={(e) => set("gender", e.target.value)}
              data-testid="celeb-gender-select"
            >
              <option value="">Unspecified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="non-binary">Non-binary</option>
            </select>
          </div>

          <div>
            <p className="overline mb-2">Headline *</p>
            <input className="input-dark" value={form.headline} onChange={(e) => set("headline", e.target.value)} placeholder="e.g., Grammy-winning vocalist · activist" data-testid="celeb-headline-input" />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="overline mb-2">Born</p>
              <input className="input-dark" value={form.born} onChange={(e) => set("born", e.target.value)} placeholder="1985, Toronto" />
            </div>
            <div>
              <p className="overline mb-2">Nationality</p>
              <input className="input-dark" value={form.nationality} onChange={(e) => set("nationality", e.target.value)} />
            </div>
            <div>
              <p className="overline mb-2">Debut Year</p>
              <input className="input-dark" value={form.debut_year} onChange={(e) => set("debut_year", e.target.value)} />
            </div>
          </div>

          <div>
            <p className="overline mb-2">Biography</p>
            <textarea className="input-dark min-h-[140px] resize-y" value={form.biography} onChange={(e) => set("biography", e.target.value)} data-testid="celeb-bio-input" />
          </div>

          {/* Genres (for Compare radar) */}
          <div data-testid="celeb-genres-section">
            <p className="overline mb-2">Genre Profile (0–100)</p>
            <p className="text-xs text-[#52525B] mb-3">Drives the comparison radar chart.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {GENRES.map((g) => (
                <label key={g} className="space-y-1">
                  <span className="text-xs text-[#A1A1AA]">{g}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="input-dark"
                    value={form.genres?.[g] ?? ""}
                    placeholder="0"
                    onChange={(e) => {
                      const raw = e.target.value;
                      const v = raw === "" ? 0 : Math.max(0, Math.min(100, parseInt(raw, 10) || 0));
                      set("genres", { ...form.genres, [g]: v });
                    }}
                    data-testid={`celeb-genre-${g}`}
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Awards */}
          <div>
            <p className="overline mb-2">Awards</p>
            <div className="flex gap-2 mb-2">
              <input className="input-dark" value={awardInput} onChange={(e) => setAwardInput(e.target.value)} placeholder="Add an award…" />
              <button className="btn-outline" onClick={() => { if (awardInput) { set("awards", [...form.awards, awardInput]); setAwardInput(""); } }}>Add</button>
            </div>
            <ul className="space-y-1">
              {form.awards.map((a, i) => (
                <li key={i} className="flex justify-between items-center text-sm text-[#F5F5DC] bg-[#1A1A1E] px-3 py-2">
                  <span>✦ {a}</span>
                  <button onClick={() => set("awards", form.awards.filter((_, idx) => idx !== i))} className="text-[#52525B] hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                </li>
              ))}
            </ul>
          </div>

          {/* Works */}
          <div>
            <p className="overline mb-2">Selected Works</p>
            <div className="grid grid-cols-3 gap-2 mb-2">
              <input className="input-dark" placeholder="Title" value={workInput.title} onChange={(e) => setWorkInput({ ...workInput, title: e.target.value })} />
              <input className="input-dark" placeholder="Year" value={workInput.year} onChange={(e) => setWorkInput({ ...workInput, year: e.target.value })} />
              <input className="input-dark" placeholder="Type (album, film...)" value={workInput.type} onChange={(e) => setWorkInput({ ...workInput, type: e.target.value })} />
            </div>
            <button className="btn-outline" onClick={() => { if (workInput.title) { set("works", [...form.works, workInput]); setWorkInput({ title: "", year: "", type: "" }); } }}>Add work</button>
            <ul className="space-y-1 mt-2">
              {form.works.map((w, i) => (
                <li key={i} className="flex justify-between items-center text-sm bg-[#1A1A1E] px-3 py-2">
                  <span className="text-[#F5F5DC]">{w.title} <span className="text-[#A1A1AA]">— {w.year} {w.type && `· ${w.type}`}</span></span>
                  <button onClick={() => set("works", form.works.filter((_, idx) => idx !== i))} className="text-[#52525B] hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                </li>
              ))}
            </ul>
          </div>

          {/* Career */}
          <div>
            <p className="overline mb-2">Career Highlights</p>
            <div className="grid grid-cols-3 gap-2 mb-2">
              <input className="input-dark" placeholder="Title" value={careerInput.title} onChange={(e) => setCareerInput({ ...careerInput, title: e.target.value })} />
              <input className="input-dark" placeholder="Year" value={careerInput.year} onChange={(e) => setCareerInput({ ...careerInput, year: e.target.value })} />
              <input className="input-dark" placeholder="Description" value={careerInput.description} onChange={(e) => setCareerInput({ ...careerInput, description: e.target.value })} />
            </div>
            <button className="btn-outline" onClick={() => { if (careerInput.title) { set("career", [...form.career, careerInput]); setCareerInput({ title: "", year: "", description: "" }); } }}>Add highlight</button>
            <ul className="space-y-1 mt-2">
              {form.career.map((c, i) => (
                <li key={i} className="flex justify-between items-center text-sm bg-[#1A1A1E] px-3 py-2">
                  <span className="text-[#F5F5DC]">{c.year} — {c.title} <span className="text-[#A1A1AA]">{c.description && `· ${c.description}`}</span></span>
                  <button onClick={() => set("career", form.career.filter((_, idx) => idx !== i))} className="text-[#52525B] hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-[#27272A]">
            <button onClick={onClose} className="btn-outline">Cancel</button>
            <button onClick={submit} disabled={saving} className="btn-gold" data-testid="celeb-save-button">{saving ? "Saving…" : "Save Profile"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConcertForm({ celeb, initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    date: initial?.date || "",
    venue: initial?.venue || "",
    city: initial?.city || "",
    country: initial?.country || "",
    ticket_url: initial?.ticket_url || "",
  });
  const submit = async () => {
    if (!form.date || !form.venue) {
      toast.error("Date and venue required");
      return;
    }
    try {
      if (initial?.id) {
        await updateConcert(celeb.id, initial.id, form);
        toast.success("Concert updated");
      } else {
        await addConcert(celeb.id, form);
        toast.success("Concert added");
      }
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed");
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-sm flex items-center justify-center p-6" data-testid="concert-form-modal">
      <div className="bg-[#141417] border border-[#27272A] p-8 max-w-lg w-full">
        <p className="overline mb-2">{initial ? "Edit" : "New"} Concert</p>
        <h3 className="font-serif text-2xl mb-6 text-[#F5F5DC]">
          {initial ? `Edit date for ${celeb.name}` : `Add date for ${celeb.name}`}
        </h3>
        <div className="space-y-4">
          <input type="date" className="input-dark" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} data-testid="concert-date-input" />
          <input className="input-dark" placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} data-testid="concert-venue-input" />
          <div className="grid grid-cols-2 gap-3">
            <input className="input-dark" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <input className="input-dark" placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          </div>
          <input className="input-dark" placeholder="Ticket URL (optional)" value={form.ticket_url} onChange={(e) => setForm({ ...form, ticket_url: e.target.value })} />
          <div className="flex justify-end gap-2 pt-4">
            <button onClick={onClose} className="btn-outline">Cancel</button>
            <button onClick={submit} className="btn-gold" data-testid="concert-save-button">
              {initial ? "Save Changes" : "Add Concert"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UpdateForm({ onClose, onSaved }) {
  const [form, setForm] = useState({ title: "", body: "" });
  const submit = async () => {
    if (!form.title || !form.body) { toast.error("Title and body required"); return; }
    await createUpdate(form);
    toast.success("Update posted");
    onSaved();
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-sm flex items-center justify-center p-6" data-testid="update-form-modal">
      <div className="bg-[#141417] border border-[#27272A] p-8 max-w-lg w-full">
        <p className="overline mb-2">Editor&apos;s Dispatch</p>
        <h3 className="font-serif text-2xl mb-6 text-[#F5F5DC]">Post moderator update</h3>
        <div className="space-y-4">
          <input className="input-dark" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="update-title-input" />
          <textarea className="input-dark min-h-[140px] resize-y" placeholder="Write the update…" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} data-testid="update-body-input" />
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={onClose} className="btn-outline">Cancel</button>
            <button onClick={submit} className="btn-gold" data-testid="update-save-button">Post Update</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const [celebs, setCelebs] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [showCelebForm, setShowCelebForm] = useState(false);
  const [editCeleb, setEditCeleb] = useState(null);
  const [concertEditor, setConcertEditor] = useState(null); // {celeb, initial?}
  const [showUpdateForm, setShowUpdateForm] = useState(false);

  const load = () => {
    listCelebrities().then(setCelebs).catch(() => {});
    listUpdates().then(setUpdates).catch(() => {});
  };
  useEffect(load, []);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-12" data-testid="admin-panel">
      <div className="fade-up">
        <p className="overline mb-3">Moderator Console</p>
        <h1 className="font-serif text-5xl md:text-6xl text-[#F5F5DC]">Editorial Desk</h1>
        <p className="text-[#A1A1AA] mt-3 max-w-2xl">
          Manage celebrity dossiers, tour dates, and dispatches to the front page.
        </p>
      </div>

      {/* CELEBRITIES SECTION */}
      <section className="mt-16">
        <div className="flex justify-between items-end mb-6">
          <div>
            <p className="overline mb-1">Roster</p>
            <h2 className="font-serif text-3xl">Celebrity Profiles</h2>
          </div>
          <button
            className="btn-gold inline-flex items-center gap-2"
            onClick={() => { setEditCeleb(null); setShowCelebForm(true); }}
            data-testid="admin-create-celebrity-button"
          >
            <Plus className="w-4 h-4" /> New Profile
          </button>
        </div>
        {celebs.length === 0 ? (
          <p className="text-sm text-[#52525B] italic border border-dashed border-[#27272A] p-8 text-center">No profiles yet.</p>
        ) : (
          <div className="space-y-2">
            {celebs.map((c) => (
              <div key={c.id} className="flex items-center gap-4 bg-[#141417] border border-[#27272A] p-4 hover:border-[#D4AF37]/40 transition-colors" data-testid={`admin-celeb-row-${c.id}`}>
                <AuthImage path={c.avatar_path} fallback="https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=80&h=80&fit=crop" className="w-14 h-14 rounded-full object-cover" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-serif text-lg text-[#F5F5DC]">{c.name}</h3>
                  <p className="text-xs text-[#A1A1AA] truncate">{c.headline}</p>
                  <p className="text-[10px] text-[#52525B] mt-1">{(c.concerts || []).length} concert dates</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button className="btn-ghost" onClick={() => setConcertEditor({ celeb: c })} data-testid={`add-concert-btn-${c.id}`} title="Add concert">
                    <Calendar className="w-4 h-4" />
                  </button>
                  <button className="btn-ghost" onClick={() => { setEditCeleb(c); setShowCelebForm(true); }} title="Edit">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    className="btn-ghost hover:text-red-400"
                    onClick={async () => {
                      if (window.confirm(`Delete ${c.name}?`)) {
                        await deleteCelebrity(c.id);
                        toast.success("Deleted");
                        load();
                      }
                    }}
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CONCERTS PER CELEB */}
      <section className="mt-16">
        <p className="overline mb-1">Tour Dates</p>
        <h2 className="font-serif text-3xl mb-6">Concert Calendar</h2>
        <div className="space-y-4">
          {celebs.filter((c) => c.concerts?.length).map((c) => (
            <div key={c.id} className="bg-[#141417] border border-[#27272A] p-5" data-testid={`admin-concert-celeb-${c.id}`}>
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-serif text-xl text-[#F5F5DC]">{c.name}</h4>
                <button
                  className="btn-ghost inline-flex items-center gap-2 text-xs"
                  onClick={() => setConcertEditor({ celeb: c })}
                  data-testid={`add-concert-row-${c.id}`}
                  title="Add concert"
                >
                  <Plus className="w-3 h-3" /> Add date
                </button>
              </div>
              <ul className="space-y-2">
                {c.concerts.map((con) => (
                  <li key={con.id} className="flex justify-between items-center text-sm gap-3" data-testid={`admin-concert-row-${con.id}`}>
                    <span className="text-[#A1A1AA] truncate">{con.date} — {con.venue}, {con.city}, {con.country}</span>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => setConcertEditor({ celeb: c, initial: con })}
                        className="text-[#52525B] hover:text-[#D4AF37]"
                        title="Edit concert"
                        data-testid={`edit-concert-btn-${con.id}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={async () => { await deleteConcert(c.id, con.id); toast.success("Removed"); load(); }}
                        className="text-[#52525B] hover:text-red-400"
                        title="Delete concert"
                        data-testid={`delete-concert-btn-${con.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {celebs.filter((c) => c.concerts?.length).length === 0 && (
            <p className="text-sm text-[#52525B] italic border border-dashed border-[#27272A] p-8 text-center">
              No concert dates scheduled yet. Use the calendar icon next to any celebrity above to add one.
            </p>
          )}
        </div>
      </section>

      {/* UPDATES SECTION */}
      <section className="mt-16">
        <div className="flex justify-between items-end mb-6">
          <div>
            <p className="overline mb-1">Front Page</p>
            <h2 className="font-serif text-3xl">Moderator Updates</h2>
          </div>
          <button className="btn-gold inline-flex items-center gap-2" onClick={() => setShowUpdateForm(true)} data-testid="admin-create-update-button">
            <Plus className="w-4 h-4" /> New Update
          </button>
        </div>
        {updates.length === 0 ? (
          <p className="text-sm text-[#52525B] italic border border-dashed border-[#27272A] p-8 text-center">No updates yet.</p>
        ) : (
          <div className="space-y-2">
            {updates.map((u) => (
              <div key={u.id} className="bg-[#141417] border border-[#27272A] p-4 flex justify-between items-start gap-4" data-testid={`admin-update-row-${u.id}`}>
                <div>
                  <p className="overline text-[10px]">{new Date(u.created_at).toLocaleString()}</p>
                  <h3 className="font-serif text-lg text-[#F5F5DC] mt-1">{u.title}</h3>
                  <p className="text-sm text-[#A1A1AA] mt-1 line-clamp-2">{u.body}</p>
                </div>
                <button onClick={async () => { await deleteUpdate(u.id); toast.success("Removed"); load(); }} className="text-[#52525B] hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {showCelebForm && <CelebrityForm initial={editCeleb} onClose={() => setShowCelebForm(false)} onSaved={load} />}
      {concertEditor && (
        <ConcertForm
          celeb={concertEditor.celeb}
          initial={concertEditor.initial}
          onClose={() => setConcertEditor(null)}
          onSaved={load}
        />
      )}
      {showUpdateForm && <UpdateForm onClose={() => setShowUpdateForm(false)} onSaved={load} />}
    </div>
  );
}
