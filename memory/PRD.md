# Starlight — Celebrity Profile Directory (PRD)

## Original Problem Statement
Build a webapp that compares celebrities. I must be able to make a profile for each individual celebrity. Upon creation, the page is laid out like a LinkedIn profile. Do not copy the branding or color scheme. Users must be able to log in and view what is there. The landing page will have a place for moderators to post updates and a section for concert dates.

## User Choices (confirmed)
- Auth: Emergent-managed Google social login
- Profile creation: admin-only
- Comparison feature: profile browsing only (no compare wizard yet)
- Concert dates: tied to each celebrity's profile
- Image uploads (avatar + banner): supported for both user and celebrity

## Personas
- **Member / Reader** — signed-in user who browses the directory, opens profiles, reads moderator updates.
- **Moderator (Admin)** — creates/edits celebrity dossiers, posts updates, manages concert dates.

## Architecture
- **Backend:** FastAPI + Motor + MongoDB, all routes under `/api`.
- **Frontend:** React 19 + Tailwind + custom dark editorial theme (Playfair Display / Outfit).
- **Auth:** Emergent Google OAuth → session cookie (httpOnly).
- **Storage:** Emergent Object Storage for image uploads. Files served via authenticated `/api/files/{path}`.

## Implemented (2026-06-18)
- Login + auth callback flow (session_id → cookie).
- Protected layout with header, role-aware nav, logout.
- Landing page: editorial hero, animated concert marquee, bento moderator updates feed, featured celebrities.
- Directory: search + category filters, image-led grid.
- Celebrity profile page: cinematic banner, overlapping avatar, biography with drop-cap, career timeline, selected works grid, upcoming concerts with date-block, vital-stats sidebar, awards.
- User profile page: own banner + avatar uploads, headline + bio editor.
- Admin panel: full CRUD for celebrities (with all fields), concert add/remove, moderator update post/delete.
- Image upload + protected file serving (blob fetch in frontend via AuthImage).

## Backlog (priority order)
- **P0:** None blocking.
- **P1:** Side-by-side celebrity comparison view (2-up dossiers).
- **P1:** Followers / popularity meter (Wikipedia / social pull).
- **P2:** Pagination for the directory once > 100 profiles.
- **P2:** Moderator update images (upload field already on backend, UI not wired yet).
- **P2:** Email notifications for new concert announcements.
- **P3:** Public read-only mode (currently all routes require login).

## Test Account
See `/app/memory/test_credentials.md` for the seeded admin session token.
