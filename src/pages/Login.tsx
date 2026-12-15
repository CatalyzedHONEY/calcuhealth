import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { signInDemoClinic, signInWithEmail } from "@/lib/calcuhealth-store";
import { isSupabaseConfigured } from "@/lib/supabase";
import { toast } from "sonner";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      toast.success("Welcome back to CalcuHEALTH");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (clinicId: string) => {
    setLoading(true);
    try {
      const user = await signInDemoClinic(clinicId);
      toast.success(`Signed in as ${user.fullName}`);
      navigate("/dashboard", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-12">
      {/* Left Showcase Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border/60 bg-grid-pattern p-12 lg:col-span-5 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-20 h-96 w-96 rounded-full bg-emerald-500/15 blur-[110px]"
        />
        <BrandMark />

        <div className="space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Your entire clinic cockpit,{" "}
            <span className="text-emerald-500">built for speed.</span>
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Manage online appointments, walk-in tokens, configurable clinical
            fields, and printable Rx from one ultra-fast workspace.
          </p>
          <div className="space-y-2.5 text-xs text-muted-foreground">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Instant `/c/your-clinic` public booking link
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              AI shorthand-to-Rx note structuring
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Strict multi-tenant clinic data isolation
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {isSupabaseConfigured
            ? "Connected to Supabase Cloud"
            : "Interactive Local Mode active"}
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="relative flex flex-col items-center justify-center px-4 py-10 lg:col-span-7">
        <div className="absolute right-6 top-6 flex items-center gap-2">
          <ThemeToggle />
        </div>

        <div className="mb-6 lg:hidden">
          <BrandMark />
        </div>

        <Card className="w-full max-w-[430px] rounded-2xl border-border/70 bg-card/90 shadow-2xl shadow-black/5">
          <CardHeader className="space-y-1.5 px-8 pb-0 pt-8">
            <CardTitle className="text-2xl font-bold tracking-tight">
              Doctor Sign In
            </CardTitle>
            <CardDescription>
              {isSupabaseConfigured
                ? "Sign in to manage your clinic portfolio, queue, and consultations."
                : "Open your CalcuHEALTH cockpit or explore a local sample clinic."}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-8 pb-8 pt-6">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                  Work Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="doctor@yourclinic.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="h-10 pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="h-10 pl-9"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-10 w-full bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Open Cockpit
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>

              {!isSupabaseConfigured && (
                <>
                  <div className="flex items-center gap-3 pt-1">
                    <Separator className="flex-1" />
                    <span className="text-[11px] text-muted-foreground">
                      1-Click Demo Clinics
                    </span>
                    <Separator className="flex-1" />
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={loading}
                      onClick={() => handleDemoLogin("clinic-mehta")}
                      className="h-10 justify-start text-xs"
                    >
                      <Sparkles className="mr-2 h-3.5 w-3.5 text-emerald-500" />
                      Dr. Arjun Mehta · General Physician
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={loading}
                      onClick={() => handleDemoLogin("clinic-smilecraft")}
                      className="h-10 justify-start text-xs"
                    >
                      <Sparkles className="mr-2 h-3.5 w-3.5 text-emerald-500" />
                      Dr. Kavya Nair · SmileCraft Dental
                    </Button>
                  </div>
                </>
              )}
            </form>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Multi-Tenant RLS</span>
              <span>·</span>
              <span>Zero Lock-In</span>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          New doctor or clinic?{" "}
          <Link
            to="/signup"
            className="font-medium text-emerald-500 underline-offset-4 hover:underline"
          >
            Create your clinic workspace free
          </Link>
        </p>
      </div>
    </div>
  );
}
