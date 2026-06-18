import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Star } from "lucide-react";

export default function Login() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate("/", { replace: true });
  }, [user, loading, navigate]);

  const handleGoogle = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(
      redirectUrl
    )}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#0A0A0C]" data-testid="login-page">
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?crop=entropy&cs=srgb&fm=jpg&w=1920&q=70')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0C] via-[#0A0A0C]/80 to-[#722F37]/30" />

      <div className="relative z-10 min-h-screen grid lg:grid-cols-2 gap-0">
        <div className="flex flex-col justify-between p-8 md:p-16">
          <div className="flex items-center gap-3 fade-up">
            <Star className="w-5 h-5 text-[#D4AF37]" />
            <span className="font-serif text-xl tracking-wide">STARLIGHT</span>
          </div>
          <div className="space-y-8 fade-up delay-200">
            <p className="overline">Editorial Edition · MMXXVI</p>
            <h1 className="font-serif text-5xl md:text-7xl leading-[0.95] tracking-tight text-[#F5F5DC]">
              The directory<br />
              for the<br />
              <em className="text-[#D4AF37] not-italic font-medium">unmistakably famous.</em>
            </h1>
            <p className="text-[#A1A1AA] max-w-md text-lg font-light leading-relaxed">
              Curated dossiers. Concert dates. Career milestones. Every page,
              composed like a magazine spread.
            </p>
          </div>
          <div className="overline">Members Only · By Invitation</div>
        </div>

        <div className="flex items-center justify-center p-8 md:p-16">
          <div
            className="w-full max-w-md backdrop-blur-2xl bg-white/[0.03] border border-white/10 p-10 shadow-2xl fade-up delay-300"
            data-testid="login-card"
          >
            <p className="overline mb-6">Member Access</p>
            <h2 className="font-serif text-3xl text-[#F5F5DC] mb-2">Sign in</h2>
            <p className="text-sm text-[#A1A1AA] mb-10">
              Continue with Google to access the directory.
            </p>
            <button
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-3 bg-white text-[#0A0A0C] py-4 font-medium hover:bg-[#F3E5AB] transition-colors"
              data-testid="auth-google-login-button"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>
            <div className="gold-divider mx-auto" />
            <p className="text-xs text-[#52525B] text-center leading-relaxed">
              By signing in, you agree to behave with editorial taste.
              The first account on this site is granted moderator privileges.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
