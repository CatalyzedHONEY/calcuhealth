import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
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
import { signUpAndOnboardClinic } from "@/lib/calcuhealth-store";
import { slugifyClinicName } from "@/lib/slots";
import { toast } from "sonner";

const SPECIALTIES = [
  "General Physician",
  "Dentistry",
  "Pediatrics",
  "Dermatology",
  "Gynecology",
  "Orthopedics",
  "Cardiology",
  "Physiotherapy",
  "ENT",
];

export default function SignupPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    doctorName: "",
    qualifications: "",
    regNumber: "",
    clinicName: "",
    specialty: "General Physician",
    city: "",
    phone: "",
    consultationFee: "500",
    email: "",
    password: "",
  });

  const previewSlug = slugifyClinicName(form.clinicName || form.doctorName || "your-clinic");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.doctorName.trim() || !form.clinicName.trim() || !form.email.trim()) {
      toast.error("Doctor name, clinic name, and email are required.");
      return;
    }
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const { clinic } = await signUpAndOnboardClinic({
        ...form,
        consultationFee: Number(form.consultationFee) || 500,
      });
      toast.success(`Welcome! ${clinic.name} is live at /c/${clinic.slug}`);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create clinic.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background bg-grid-pattern px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <BrandMark />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        </div>

        <Card className="overflow-hidden rounded-2xl border-border/80 bg-card/95 shadow-2xl shadow-black/5">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />
          <CardHeader className="border-b border-border/70 pb-5">
            <CardTitle className="text-xl font-bold">
              Launch Your Clinic on CalcuHEALTH
            </CardTitle>
            <CardDescription>
              Create your doctor profile, public booking URL, and custom clinical
              cockpit in under 2 minutes.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="doctorName">Doctor Full Name *</Label>
                  <Input
                    id="doctorName"
                    required
                    placeholder="e.g., Dr. Sneha Verma"
                    value={form.doctorName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, doctorName: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qualifications">Qualifications</Label>
                  <Input
                    id="qualifications"
                    placeholder="e.g., MBBS, MD"
                    value={form.qualifications}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, qualifications: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="clinicName">Clinic / Practice Name *</Label>
                  <Input
                    id="clinicName"
                    required
                    placeholder="e.g., Verma Care Clinic"
                    value={form.clinicName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, clinicName: e.target.value }))
                    }
                  />
                  <p className="text-[11px] text-emerald-500">
                    Public URL: calcuhealth/c/<strong>{previewSlug}</strong>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="specialty">Specialty</Label>
                  <select
                    id="specialty"
                    value={form.specialty}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, specialty: e.target.value }))
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {SPECIALTIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="regNumber">Medical Reg. No.</Label>
                  <Input
                    id="regNumber"
                    placeholder="e.g., MCI-54920"
                    value={form.regNumber}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, regNumber: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    placeholder="e.g., Pune"
                    value={form.city}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, city: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fee">Consultation Fee (₹)</Label>
                  <Input
                    id="fee"
                    type="number"
                    min={0}
                    value={form.consultationFee}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        consultationFee: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Clinic Phone</Label>
                  <Input
                    id="phone"
                    placeholder="+91 98..."
                    value={form.phone}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, phone: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-email">Work Email *</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    required
                    placeholder="doctor@clinic.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, email: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password">Password *</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    required
                    placeholder="Min 6 characters"
                    value={form.password}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, password: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border/60 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Instant public booking page
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Custom required clinical fields
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  AI Scribe &amp; Rx PDF
                </span>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full bg-emerald-500 font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Clinic Workspace...
                  </>
                ) : (
                  <>
                    Create Clinic &amp; Open Cockpit
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
