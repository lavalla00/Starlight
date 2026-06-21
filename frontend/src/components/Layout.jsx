import React from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import AuthImage from "@/components/AuthImage";
import AddressGate from "@/components/AddressGate";
import GenderToggle from "@/components/GenderToggle";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { LogOut, Star, ChevronDown, BookOpen, Music } from "lucide-react";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const linkCls = ({ isActive }) =>
    `text-sm tracking-wide transition-colors ${
      isActive ? "text-[#D4AF37]" : "text-[#A1A1AA] hover:text-[#F5F5DC]"
    }`;

  const directoryActive =
    location.pathname.startsWith("/celebrities") || location.pathname.startsWith("/genres");

  return (
    <div className="min-h-screen flex flex-col" data-testid="app-layout">
      <header
        className="fixed top-0 w-full z-50 backdrop-blur-xl bg-[#0A0A0C]/85 border-b border-white/5"
        data-testid="main-header"
      >
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group" data-testid="logo-link">
            <Star className="w-5 h-5 text-[#D4AF37]" />
            <span className="font-serif text-xl tracking-wide text-[#F5F5DC] group-hover:text-[#D4AF37] transition-colors">
              STARLIGHT
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <NavLink to="/" end className={linkCls} data-testid="nav-home">
              Home
            </NavLink>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={`inline-flex items-center gap-1 text-sm tracking-wide transition-colors focus:outline-none ${
                    directoryActive ? "text-[#D4AF37]" : "text-[#A1A1AA] hover:text-[#F5F5DC]"
                  }`}
                  data-testid="nav-directory"
                >
                  Directory <ChevronDown className="w-3 h-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="bg-[#141417] border border-[#27272A] text-[#F5F5DC] min-w-[180px]"
              >
                <DropdownMenuItem asChild>
                  <Link
                    to="/celebrities"
                    className="cursor-pointer flex items-center gap-2"
                    data-testid="nav-directory-all"
                  >
                    <BookOpen className="w-3 h-3 text-[#D4AF37]" />
                    All Profiles
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/genres"
                    className="cursor-pointer flex items-center gap-2"
                    data-testid="nav-directory-genres"
                  >
                    <Music className="w-3 h-3 text-[#D4AF37]" />
                    By Genre
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <NavLink to="/compare" className={linkCls} data-testid="nav-compare">
              Compare
            </NavLink>
            <NavLink to="/profile" className={linkCls} data-testid="nav-profile">
              My Profile
            </NavLink>
            {user?.is_admin && (
              <NavLink to="/admin" className={linkCls} data-testid="nav-admin">
                Admin
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-3 md:gap-4">
            {user ? <GenderToggle /> : null}
            {user ? (
              <>
                <div className="flex items-center gap-3">
                  <AuthImage
                    path={user.avatar_path}
                    fallback={user.picture || "https://images.unsplash.com/photo-1527203561188-dae1bc1a417f?w=80&h=80&fit=crop"}
                    alt={user.name}
                    className="w-9 h-9 rounded-full object-cover border border-[#D4AF37]/40"
                    data-testid="header-user-avatar"
                  />
                  <span className="hidden sm:inline text-sm text-[#F5F5DC]" data-testid="header-user-name">
                    {user.name}
                  </span>
                </div>
                <button
                  onClick={async () => {
                    await logout();
                    navigate("/login");
                  }}
                  className="btn-ghost"
                  data-testid="logout-button"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      </header>
      <main className="flex-1 pt-20">{children}</main>
      <AddressGate />
      <footer className="border-t border-white/5 py-10 px-6 mt-20">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="overline">Starlight Directory — Editorial Edition</p>
          <p className="text-xs text-[#52525B]">
            Curated profiles. Crafted with intention.
          </p>
        </div>
      </footer>
    </div>
  );
}
