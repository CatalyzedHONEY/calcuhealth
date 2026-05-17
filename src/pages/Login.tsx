"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

type LoginStatus = "idle" | "loading" | "success" | "error";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<LoginStatus>("idle");

  const handleLogin = async () => {
    if (!email || !password) {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
      return;
    }

    setStatus("loading");

    // Replace this with your real auth call
    await new Promise((res) => setTimeout(res, 1500));

    setStatus("success");
  };

  const btnContent: Record<LoginStatus, React.ReactNode> = {
    idle: (
      <>
        Sign in <ArrowRight className="w-4 h-4 ml-1" />
      </>
    ),
    loading: (
      <>
        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in…
      </>
    ),
    success: (
      <>
        <CheckCircle className="w-4 h-4 mr-2" /> Signed in
      </>
    ),
    error: (
      <>
        <AlertCircle className="w-4 h-4 mr-2" /> Fill in all fields
      </>
    ),
  };

  const btnClass: Record<LoginStatus, string> = {
    idle: "bg-[#0F6E56] hover:bg-[#085041] text-white",
    loading: "bg-[#0F6E56] text-white opacity-80 cursor-not-allowed",
    success: "bg-[#0F6E56] text-white",
    error: "bg-destructive text-destructive-foreground",
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 px-4 py-10 font-sans">
      <Card className="w-full max-w-md rounded-2xl shadow-none border border-border/50">
        <CardContent className="p-10">

          {/* Brand */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-9 h-9 rounded-xl bg-[#0F6E56] flex items-center justify-center flex-shrink-0">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 3v7M10 10l5-3M10 10l-5-3"
                  stroke="white"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="3" r="1.5" fill="white" />
                <circle cx="15" cy="7" r="1.5" fill="white" />
                <circle cx="5" cy="7" r="1.5" fill="white" />
              </svg>
            </div>
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Meridian Health
            </span>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-semibold tracking-tight text-foreground mb-1">
            Welcome back
          </h1>
          <p className="text-sm text-muted-foreground mb-8">
            Sign in to your clinical workspace
          </p>

          {/* Email */}
          <div className="space-y-1.5 mb-4">
            <Label
              htmlFor="email"
              className="text-xs uppercase tracking-wider text-muted-foreground font-medium"
            >
              Email address
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                id="email"
                type="email"
                placeholder="you@clinic.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 bg-muted/50 focus:bg-background focus-visible:ring-[#1D9E75]/30 focus-visible:border-[#1D9E75]"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5 mb-6">
            <Label
              htmlFor="password"
              className="text-xs uppercase tracking-wider text-muted-foreground font-medium"
            >
              Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                id="password"
                type="password"
                placeholder="••••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 bg-muted/50 focus:bg-background focus-visible:ring-[#1D9E75]/30 focus-visible:border-[#1D9E75]"
              />
            </div>
            <div className="flex justify-end mt-1">
              <a
                href="#"
                className="text-xs text-[#1D9E75] hover:underline"
              >
                Forgot password?
              </a>
            </div>
          </div>

          {/* Login Button */}
          <Button
            className={`w-full flex items-center justify-center transition-colors ${btnClass[status]}`}
            disabled={status === "loading" || status === "success"}
            onClick={handleLogin}
          >
            {btnContent[status]}
          </Button>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              or continue with
            </span>
            <Separator className="flex-1" />
          </div>

          {/* SSO Button */}
          <Button
            variant="outline"
            className="w-full flex items-center justify-center gap-2"
            onClick={() => {}}
          >
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <rect x="2" y="2" width="7" height="7" rx="1" fill="#0F6E56" />
              <rect x="11" y="2" width="7" height="7" rx="1" fill="#5DCAA5" />
              <rect x="2" y="11" width="7" height="7" rx="1" fill="#9FE1CB" />
              <rect x="11" y="11" width="7" height="7" rx="1" fill="#1D9E75" />
            </svg>
            Single sign-on (SSO)
          </Button>

          {/* Footer */}
          <p className="text-center text-xs text-muted-foreground mt-6">
            New to Meridian?{" "}
            <a href="#" className="text-[#1D9E75] font-medium hover:underline">
              Request access
            </a>
          </p>

          {/* Trust Badge */}
          <div className="flex items-center justify-center gap-1.5 mt-5 text-[11px] text-muted-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D9E75]" />
            HIPAA compliant · 256-bit encryption · SOC 2 certified
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
