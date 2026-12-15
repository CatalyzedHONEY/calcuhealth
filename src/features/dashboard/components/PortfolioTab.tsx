import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Copy,
  Crown,
  ExternalLink,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listPortfolioRequests,
  normalizePortfolio,
  submitPortfolioRequest,
  updateClinic,
  uploadClinicAsset,
} from "@/lib/calcuhealth-store";
import type {
  Clinic,
  ClinicPortfolio,
  CustomPortfolioRequest,
  PortfolioAccentPreset,
} from "@/types/calcuhealth";
import { toast } from "sonner";

interface PortfolioTabProps {
  clinic: Clinic;
}

const ACCENT_PRESETS: {
  id: PortfolioAccentPreset;
  label: string;
  swatch: string;
}[] = [
  { id: "emerald", label: "Clinical Emerald", swatch: "from-emerald-500 to-teal-400" },
  { id: "cyan", label: "Ocean Cyan", swatch: "from-cyan-500 to-sky-400" },
  { id: "indigo", label: "Royal Indigo", swatch: "from-indigo-500 to-violet-500" },
  { id: "rose", label: "Warm Rose", swatch: "from-rose-500 to-pink-400" },
  { id: "amber", label: "Amber Gold", swatch: "from-amber-500 to-orange-400" },
];

export function PortfolioTab({ clinic }: PortfolioTabProps) {
  const [portfolio, setPortfolio] = useState<ClinicPortfolio>(() =>
    normalizePortfolio(clinic.portfolio)
  );
  const [tagline, setTagline] = useState(clinic.tagline);
  const [bio, setBio] = useState(clinic.bio);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);

  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [newHighlight, setNewHighlight] = useState("");
  const [serviceTitle, setServiceTitle] = useState("");
  const [serviceDesc, setServiceDesc] = useState("");

  // Personalized Portfolio (Premium Service) request state
  const [requests, setRequests] = useState<CustomPortfolioRequest[]>([]);
  const [reqName, setReqName] = useState(clinic.doctorName);
  const [reqPhone, setReqPhone] = useState(clinic.phone);
  const [reqStyle, setReqStyle] = useState("Editorial Minimal + Specialty Showcase");
  const [reqDomain, setReqDomain] = useState("");
  const [reqNotes, setReqNotes] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);

  useEffect(() => {
    listPortfolioRequests(clinic.id).then(setRequests).catch(() => {});
  }, [clinic.id]);

  const portfolioUrl = `${window.location.origin}/c/${clinic.slug}`;

  const copyUrl = async () => {
    await navigator.clipboard.writeText(portfolioUrl);
    setCopied(true);
    toast.success("Portfolio link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImageUpload = async (
    file: File | undefined,
    target: "avatar" | "cover" | "gallery"
  ) => {
    if (!file) return;
    setUploadingTarget(target);
    try {
      const url = await uploadClinicAsset(clinic.id, file, target);
      if (target === "avatar") {
        setPortfolio((p) => ({ ...p, avatarUrl: url }));
      } else if (target === "cover") {
        setPortfolio((p) => ({ ...p, coverUrl: url }));
      } else {
        setPortfolio((p) => ({
          ...p,
          galleryUrls: [...p.galleryUrls, url].slice(0, 8),
        }));
      }
      toast.success("Image uploaded—click Save Portfolio to publish.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateClinic(clinic.id, {
        tagline: tagline.trim(),
        bio: bio.trim(),
        portfolio,
      });
      toast.success("Clinic portfolio saved & published!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save portfolio.");
    } finally {
      setSaving(false);
    }
  };

  const addHighlight = () => {
    const val = newHighlight.trim();
    if (!val) return;
    setPortfolio((p) => ({ ...p, highlights: [...p.highlights, val] }));
    setNewHighlight("");
  };

  const addService = () => {
    if (!serviceTitle.trim()) {
      toast.error("Enter a treatment or service name.");
      return;
    }
    setPortfolio((p) => ({
      ...p,
      services: [
        ...p.services,
        {
          id: `srv-${Date.now()}`,
          title: serviceTitle.trim(),
          description: serviceDesc.trim(),
        },
      ],
    }));
    setServiceTitle("");
    setServiceDesc("");
  };

  const addGalleryByUrl = () => {
    const url = newGalleryUrl.trim();
    if (!url) return;
    setPortfolio((p) => ({
      ...p,
      galleryUrls: [...p.galleryUrls, url].slice(0, 8),
    }));
    setNewGalleryUrl("");
  };

  const handleSubmitCustomRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqPhone.trim()) {
      toast.error("Please provide your name and phone/WhatsApp number.");
      return;
    }
    setSubmittingReq(true);
    try {
      const created = await submitPortfolioRequest({
        clinicId: clinic.id,
        currentPortfolio: portfolio,
        contactName: reqName,
        contactPhone: reqPhone,
        preferredStyle: reqStyle,
        customDomainWanted: reqDomain,
        requirements: reqNotes,
      });
      setRequests((prev) => [created, ...prev]);
      setPortfolio((p) => ({ ...p, customPortfolioStatus: "requested" }));
      setReqNotes("");
      toast.success("Personalized portfolio request submitted!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit request.");
    } finally {
      setSubmittingReq(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Portfolio Banner */}
      <Card className="rounded-2xl border-emerald-500/30 bg-emerald-500/5 shadow-none">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Your Default Clinic Portfolio (Live)
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">{portfolioUrl}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Patients visiting this link see your personal portfolio, photos, treatments, and slot booking.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={copyUrl}>
              {copied ? (
                <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="mr-1.5 h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>
            <Button type="button" size="sm" asChild>
              <Link to={`/c/${clinic.slug}`} target="_blank">
                Open My Portfolio
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Photos & Theme */}
        <Card className="rounded-2xl shadow-none">
          <CardHeader className="border-b border-border py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <ImagePlus className="h-4 w-4 text-emerald-500" />
              Photos, Cover &amp; Portfolio Theme
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Doctor Portrait */}
              <div className="space-y-2.5">
                <Label>Doctor Portrait Photo</Label>
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted">
                    {portfolio.avatarUrl ? (
                      <img
                        src={portfolio.avatarUrl}
                        alt="Doctor portrait"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">No photo</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                      {uploadingTarget === "avatar" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      Upload Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], "avatar")}
                      />
                    </label>
                    <Input
                      placeholder="Or paste image URL (https://...)"
                      value={portfolio.avatarUrl}
                      onChange={(e) =>
                        setPortfolio((p) => ({ ...p, avatarUrl: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Cover Banner */}
              <div className="space-y-2.5">
                <Label>Clinic Cover Banner</Label>
                <div className="space-y-2">
                  <div className="flex h-20 w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                    {portfolio.coverUrl ? (
                      <img
                        src={portfolio.coverUrl}
                        alt="Clinic cover"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Optional cover photo (uses accent gradient by default)
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                      {uploadingTarget === "cover" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      Upload Cover
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files?.[0], "cover")}
                      />
                    </label>
                    <Input
                      placeholder="Or paste cover URL"
                      value={portfolio.coverUrl}
                      onChange={(e) =>
                        setPortfolio((p) => ({ ...p, coverUrl: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Theme Preset */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5 text-muted-foreground" />
                Portfolio Accent Palette
              </Label>
              <div className="flex flex-wrap gap-2.5">
                {ACCENT_PRESETS.map((preset) => {
                  const active = portfolio.accentPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setPortfolio((p) => ({ ...p, accentPreset: preset.id }))
                      }
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                        active
                          ? "border-emerald-500 bg-emerald-500/10 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full bg-gradient-to-r ${preset.swatch}`}
                      />
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clinic Photo Gallery */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <Label>Clinic Gallery Photos (Interior, Reception, Equipment)</Label>
                <span className="text-xs text-muted-foreground">
                  {portfolio.galleryUrls.length} / 8 photos
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted">
                  {uploadingTarget === "gallery" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Gallery Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], "gallery")}
                  />
                </label>
                <Input
                  className="max-w-xs"
                  placeholder="Or paste photo URL..."
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                />
                <Button type="button" variant="outline" size="sm" onClick={addGalleryByUrl}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add URL
                </Button>
              </div>

              {portfolio.galleryUrls.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {portfolio.galleryUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="group relative aspect-video overflow-hidden rounded-xl border border-border bg-muted"
                    >
                      <img
                        src={url}
                        alt={`Clinic gallery ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPortfolio((p) => ({
                            ...p,
                            galleryUrls: p.galleryUrls.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white opacity-90 hover:bg-destructive"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Story, Highlights & Services */}
        <Card className="rounded-2xl shadow-none">
          <CardHeader className="border-b border-border py-4">
            <CardTitle className="text-base">
              Practice Story, Experience &amp; Services
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Practice Headline / Tagline</Label>
                <Input
                  placeholder="e.g., Compassionate primary & preventive family care"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Experience</Label>
                  <Input
                    placeholder="e.g., 10+ years"
                    value={portfolio.experienceYears}
                    onChange={(e) =>
                      setPortfolio((p) => ({ ...p, experienceYears: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Languages</Label>
                  <Input
                    placeholder="English, Hindi..."
                    value={portfolio.languages}
                    onChange={(e) =>
                      setPortfolio((p) => ({ ...p, languages: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>About Doctor &amp; Clinic Bio</Label>
              <textarea
                rows={3}
                placeholder="Share your clinical background, approach to patient care, and key areas of focus..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            {/* Key Highlights */}
            <div className="space-y-2 border-t border-border pt-4">
              <Label>Credentials &amp; Key Highlights</Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  className="max-w-sm"
                  placeholder="e.g., Fellowship in Diabetology, In-house ECG..."
                  value={newHighlight}
                  onChange={(e) => setNewHighlight(e.target.value)}
                />
                <Button type="button" variant="outline" size="sm" onClick={addHighlight}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add Highlight
                </Button>
              </div>
              {portfolio.highlights.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {portfolio.highlights.map((item, idx) => (
                    <Badge key={`${item}-${idx}`} variant="outline" className="gap-1.5 py-1">
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          setPortfolio((p) => ({
                            ...p,
                            highlights: p.highlights.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Services & Treatments */}
            <div className="space-y-3 border-t border-border pt-4">
              <Label>Services &amp; Treatments Offered</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <Input
                  className="sm:col-span-4"
                  placeholder="Service (e.g., Diabetes Care)"
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                />
                <Input
                  className="sm:col-span-6"
                  placeholder="Short description shown on portfolio..."
                  value={serviceDesc}
                  onChange={(e) => setServiceDesc(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addService}
                  className="sm:col-span-2"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              {portfolio.services.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {portfolio.services.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-border bg-muted/30 p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold">{srv.title}</p>
                        {srv.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {srv.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPortfolio((p) => ({
                            ...p,
                            services: p.services.filter((s) => s.id !== srv.id),
                          }))
                        }
                        className="text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Map & Social Links */}
            <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Google Maps Link
                </Label>
                <Input
                  placeholder="https://maps.google.com/..."
                  value={portfolio.mapsUrl}
                  onChange={(e) =>
                    setPortfolio((p) => ({ ...p, mapsUrl: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                  Clinic Website (optional)
                </Label>
                <Input
                  placeholder="https://..."
                  value={portfolio.websiteUrl}
                  onChange={(e) =>
                    setPortfolio((p) => ({ ...p, websiteUrl: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Instagram / Social Link
                </Label>
                <Input
                  placeholder="https://instagram.com/..."
                  value={portfolio.instagramUrl}
                  onChange={(e) =>
                    setPortfolio((p) => ({ ...p, instagramUrl: e.target.value }))
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={saving}
            className="h-11 bg-emerald-600 px-8 font-semibold text-white hover:bg-emerald-700"
          >
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving Portfolio..." : "Save Default Portfolio"}
          </Button>
        </div>
      </form>

      {/* Personalized Custom Portfolio (Premium Service) */}
      <Card className="overflow-hidden rounded-2xl border-fuchsia-500/35 bg-gradient-to-br from-fuchsia-500/5 via-background to-cyan-500/5 shadow-none">
        <CardHeader className="border-b border-border/70 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Crown className="h-4 w-4 text-fuchsia-400" />
              Request a Personalized Clinic Dashboard &amp; Portfolio
            </CardTitle>
            <Badge className="bg-fuchsia-500/15 text-fuchsia-400 hover:bg-fuchsia-500/20">
              <Sparkles className="mr-1 h-3 w-3" />
              Premium Service
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Your default portfolio above is ready automatically. If you want a
            custom-built clinic portfolio layout, custom domain setup, or tailored
            dashboard modules crafted specifically for your practice, submit a request below.
          </p>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          <form onSubmit={handleSubmitCustomRequest} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Your Name *</Label>
                <Input
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp / Phone Number *</Label>
                <Input
                  required
                  placeholder="+91 98..."
                  value={reqPhone}
                  onChange={(e) => setReqPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Preferred Design Style</Label>
                <Input
                  value={reqStyle}
                  onChange={(e) => setReqStyle(e.target.value)}
                  placeholder="e.g., Warm Luxury Dental Studio, Minimalist Ortho..."
                />
              </div>
              <div className="space-y-1.5">
                <Label>Custom Domain Wanted (optional)</Label>
                <Input
                  value={reqDomain}
                  onChange={(e) => setReqDomain(e.target.value)}
                  placeholder="e.g., drsharmaclinic.com"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Custom Features or Design Notes</Label>
              <textarea
                rows={2}
                value={reqNotes}
                onChange={(e) => setReqNotes(e.target.value)}
                placeholder="Describe any custom sections, multi-doctor display, before/after gallery, or custom workflow modules..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                We&apos;ll reach out on your phone/WhatsApp to finalize scope.
              </span>
              <Button
                type="submit"
                disabled={submittingReq}
                className="bg-fuchsia-600 font-semibold text-white hover:bg-fuchsia-700"
              >
                {submittingReq ? "Submitting..." : "Request Personalized Portfolio"}
              </Button>
            </div>
          </form>

          {requests.length > 0 && (
            <div className="space-y-2 border-t border-border/70 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Submitted Custom Requests
              </p>
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-4 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium">{r.preferredStyle || "Custom Portfolio"}</p>
                    <p className="text-muted-foreground">
                      {r.customDomainWanted || "CalcuHEALTH URL"} ·{" "}
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="outline" className="uppercase">
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
