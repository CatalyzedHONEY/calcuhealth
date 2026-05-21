"use client";
 

import {
  useState,
  useCallback,
  useEffect
} from "react"

import { useAppointments } from "../hooks/useAppointments"
import { useCreateAppointment } from "../hooks/useCreateAppointment"
import { useUpdateAppointment } from "../hooks/useUpdateAppointment"


import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  HeartPulse,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Building2,
} from "lucide-react";
 
// ─── Types ─────────────────────────────────────────────────────────────────
 
interface LoginFormState {
  email: string;
  password: string;
}
 
interface LoginError {
  field: "email" | "password" | "global" | null;
  message: string;
}
 
// ─── Helpers ───────────────────────────────────────────────────────────────
 
function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
 
function resolveErrorMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "Invalid email or password. Please try again.";
    case "email_not_confirmed":
      return "Please verify your email before signing in.";
    case "user_not_found":
      return "No account found with this email.";
    case "too_many_requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}
 
// ─── Sub-components ────────────────────────────────────────────────────────
 
function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 shadow-md shadow-emerald-600/20">
        <HeartPulse className="h-4.5 w-4.5 text-white" strokeWidth={2} />
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-base font-semibold tracking-tight text-foreground">
          Clinic OS
        </span>
        <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
          AI-Native EHR Platform
        </span>
      </div>
    </div>
  );
}
 
function TrustFooter() {
  return (
    <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
      <span>HIPAA Compliant</span>
      <span className="opacity-40">·</span>
      <span>256-bit TLS</span>
      <span className="opacity-40">·</span>
      <span>SOC 2 Type II</span>
    </div>
  );
}
 
interface FieldErrorProps {
  message: string;
}
 
function FieldError({ message }: FieldErrorProps) {
  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}
 
interface GlobalErrorProps {
  message: string;
}
 
function GlobalError({ message }: GlobalErrorProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
      <p className="text-sm text-destructive">{message}</p>
    </div>
  );
}
 
// ─── Page ──────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const navigate = useNavigate();

  const {
  appointments,
  loading: appointmentsLoading,
  error: appointmentsError
} = useAppointments()

const {
  create,
  loading: createLoading,
  error: createError
} = useCreateAppointment()


const {
  update,
  loading: updateLoading,
  error: updateError
} = useUpdateAppointment()





  
 
  const [form, setForm] = useState<LoginFormState>({ email: "", password: "" });
  const [error, setError] = useState<LoginError>({ field: null, message: "" });
  const [loading, setLoading] = useState(false);
 
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setForm((prev) => ({ ...prev, [name]: value }));
      // Clear error on input change
      if (error.field === name || error.field === "global") {
        setError({ field: null, message: "" });
      }
    },
    [error.field]
  );

  const handleSubmit = async (
  e: React.FormEvent<HTMLFormElement>
) => {

  e.preventDefault()

  setError({
    field: null,
    message: ""
  })

  const {
    email,
    password
  } = form

  const trimmedEmail =
    email.trim()

  if (!trimmedEmail) {
    setError({
      field: "email",
      message:
        "Email is required."
    })

    return
  }

  if (
    !validateEmail(
      trimmedEmail
    )
  ) {
    setError({
      field: "email",
      message:
        "Enter a valid email address."
    })

    return
  }

  

  if (
    password.length < 6
  ) {

    setError({
      field: "password",
      message:
        "Password must be at least 6 characters."
    })

    return
  }

  setLoading(true)

  try {

    const {
      error:
        authError
    } =
      await supabase
        .auth
        .signInWithPassword({
          email:
            trimmedEmail,

          password
        })

    if (
      authError
    ) {

      setError({
        field:
          "global",

        message:
          resolveErrorMessage(
            authError.code
          )
      })

      return
    }

    navigate(
      "/dashboard",
      {
        replace:
          true
      }
    )

  } catch {

    setError({
      field:
        "global",

      message:
        "A network error occurred."
    })

  } finally {

    setLoading(
      false
    )

  }

}
 

 
  const emailHasError = error.field === "email";
  const passwordHasError = error.field === "password";

  useEffect(() => {
  console.log("HOOK:", {
  appointments,
  appointmentsLoading,
  appointmentsError
})
}, [
  appointments,
  appointmentsLoading,
  appointmentsError
])

  
 
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
 
      {/* Subtle background gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-emerald-500/5 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[300px] w-[400px] rounded-full bg-emerald-600/5 blur-3xl" />
      </div>
 
      {/* Enterprise badge */}
      <div className="mb-8 flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3.5 py-1.5 text-[12px] text-muted-foreground backdrop-blur-sm">
        <Building2 className="h-3.5 w-3.5 text-emerald-600" />
        <span>Multi-tenant clinical workspace</span>
      </div>
 
      {/* Card */}
      <Card className="w-full max-w-[400px] rounded-2xl border border-border/60 bg-background/80 shadow-xl shadow-black/5 backdrop-blur-md">
        <CardHeader className="space-y-5 px-8 pb-0 pt-8">
          <BrandMark />
          <div>
            <CardTitle className="text-xl font-semibold tracking-tight text-foreground">
              Sign in to your workspace
            </CardTitle>
            <CardDescription className="mt-1 text-[13.5px] text-muted-foreground">
              Enter your credentials to access the platform.
            </CardDescription>
          </div>
        </CardHeader>
 
        <CardContent className="px-8 pb-8 pt-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
 
            {/* Global error */}
            {error.field === "global" && (
              <GlobalError message={error.message} />
            )}
 
            {/* Email */}
            <div className="space-y-1.5">
              <Label
 
   
                htmlFor="email"
                className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground"
              >
                Work email
              </Label>
              <div className="relative">
                <Mail
                  className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="you@clinic.com"
                  value={form.email}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={emailHasError}
                  aria-describedby={emailHasError ? "email-error" : undefined}
                  className={`h-10 pl-10 text-sm transition-shadow focus-visible:ring-emerald-500/30 ${
                    emailHasError
                      ? "border-destructive focus-visible:ring-destructive/20"
                      : ""
                  }`}
                />
              </div>
              {emailHasError && (
                <span id="email-error">
                  <FieldError message={error.message} />
                </span>
              )}
            </div>
 
            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="password"
                  className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground"
                >
                  Password
                </Label>
                <a
                  href="/forgot-password"
                  tabIndex={loading ? -1 : 0}
                  className="text-[12px] font-medium text-emerald-600 transition-colors hover:text-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 rounded-sm"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock
                  className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  value={form.password}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={passwordHasError}
                  aria-describedby={
                    passwordHasError ? "password-error" : undefined
                  }
                  className={`h-10 pl-10 text-sm transition-shadow focus-visible:ring-emerald-500/30 ${
                    passwordHasError
                      ? "border-destructive focus-visible:ring-destructive/20"
                      : ""
                  }`}
                />
              </div>
              {passwordHasError && (
                <span id="password-error">
                  <FieldError message={error.message} />
                </span>
              )}
            </div>
 
            {/* Submit */}
            <Button
              type="submit"
              disabled={loading}
              className="mt-2 h-10 w-full gap-2 bg-emerald-600 text-sm font-medium text-white shadow-sm shadow-emerald-600/20 transition-all hover:bg-emerald-700 hover:shadow-md hover:shadow-emerald-600/25 active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
 
            {/* SSO divider */}
            <div className="flex items-center gap-3 pt-1">
              <Separator className="flex-1" />
              <span className="text-[11px] text-muted-foreground">
                or
              </span>
              <Separator className="flex-1" />
            </div>
 
            {/* SSO */}
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              className="h-10 w-full gap-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
              onClick={() => {
                // Wire up: supabase.auth.signInWithSSO({ domain: tenantDomain })
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="7" height="7" rx="1" fill="#059669" />
                <rect x="11" y="2" width="7" height="7" rx="1" fill="#34d399" />
                <rect x="2" y="11" width="7" height="7" rx="1" fill="#6ee7b7" />
                <rect x="11" y="11" width="7" height="7" rx="1" fill="#10b981" />
              </svg>
              Continue with SSO
            </Button>
          </form>
 
          {/* Footer trust signals */}
          <div className="mt-7">
            <TrustFooter />
          </div>
        </CardContent>
      </Card>
 
      {/* Bottom footnote */}
      <p className="mt-6 text-center text-[12px] text-muted-foreground">
        Don't have access?{" "}
        <a
          href="mailto:access@clinicos.ai"
          className="font-medium text-emerald-600 underline-offset-4 hover:underline"
        >
          Request a workspace
        </a>
      </p>
    </div>
  );
}