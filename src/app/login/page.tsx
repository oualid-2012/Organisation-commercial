"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Globe2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();
  const mapboxReady = Boolean(process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN);

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabaseReady) {
      setError(
        "Supabase environment variables are not configured yet. Follow the setup guide below or launch Local Demo Mode."
      );
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        router.push("/");
        router.refresh();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setNotice(
            "Account created! Check your email inbox to confirm your address before signing in."
          );
          setMode("signin");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleEnterDemoMode() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("globe_crm_demo_mode", "1");
    }
    router.push("/?demo=1");
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070B14] text-white flex items-center justify-center p-4 sm:p-8">
      {/* Ambient orbital glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-48 -left-48 h-[520px] w-[520px] rounded-full bg-cyan-500/15 blur-[130px]" />
        <div className="absolute -bottom-48 -right-48 h-[520px] w-[520px] rounded-full bg-blue-600/20 blur-[140px]" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(56,189,248,0.22) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Brand & Architecture Panel */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between border border-cyan-400/20">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-medium mb-6">
              <Globe2 className="w-4 h-4" />
              <span>3D Spatial Command CRM</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Globe Business Manager{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                3D
              </span>
            </h1>

            <p className="mt-3 text-sm text-slate-300/85 leading-relaxed">
              Manage commercial locations, high-priority orders, operational
              notes, and verified geocoded imports on an interactive 3D
              satellite Earth.
            </p>

            <div className="mt-6 space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-white/5">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-white block">
                    Row-Level Security Enforced
                  </span>
                  First registered user is automatically promoted to{" "}
                  <span className="text-cyan-300 font-medium">Admin</span>.
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-white/5">
                <KeyRound className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 space-y-1">
                  <span className="font-semibold text-white block">
                    Environment Status
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        supabaseReady ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    <span>
                      Supabase:{" "}
                      {supabaseReady ? "Connected" : "Missing env vars"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        mapboxReady ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    <span>
                      Mapbox 3D:{" "}
                      {mapboxReady ? "Token detected" : "Preview mode"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10">
            <button
              type="button"
              onClick={handleEnterDemoMode}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Launch Local Demo Mode (DEMO)</span>
            </button>
            <p className="mt-2 text-[11px] text-slate-400 text-center">
              All sample entities are clearly marked [DEMO] and saved locally in
              your browser.
            </p>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 sm:p-8 border border-white/10 flex flex-col justify-center">
          <div className="flex gap-2 p-1 rounded-xl bg-slate-900/80 border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                mode === "signin"
                  ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                mode === "signup"
                  ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          {!supabaseReady && (
            <div className="mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 space-y-1.5">
              <div className="font-semibold flex items-center gap-2 text-amber-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Supabase Configuration Required for Live Auth</span>
              </div>
              <p className="text-amber-100/80 leading-relaxed">
                Add{" "}
                <code className="px-1 py-0.5 rounded bg-black/40 text-cyan-300">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                and{" "}
                <code className="px-1 py-0.5 rounded bg-black/40 text-cyan-300">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                to <code className="text-cyan-300">.env.local</code> and execute{" "}
                <code className="text-cyan-300">
                  supabase/migrations/001_initial_schema.sql
                </code>
                . Or click <strong>Launch Local Demo Mode (DEMO)</strong> on the
                left to explore immediately.
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {mode === "signin" ? "Sign In to Command Center" : "Create Account"}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
