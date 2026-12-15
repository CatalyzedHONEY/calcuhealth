import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ExternalLink,
  Globe,
  LayoutDashboard,
  Search,
  Settings,
  Stethoscope,
  Tv,
  Users,
  X,
} from "lucide-react";
import type { Clinic, Patient } from "@/types/calcuhealth";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  clinic: Clinic;
  patients: Patient[];
  onNavigateTab: (tab: "overview" | "consult" | "patients" | "appointments" | "portfolio" | "settings") => void;
  onOpenConsult: (patientId: string) => void;
}

export function CommandPalette({
  open,
  onClose,
  clinic,
  patients,
  onNavigateTab,
  onOpenConsult,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const actions = useMemo(
    () => [
      {
        id: "nav-overview",
        label: "Go to Command Center",
        hint: "Queue & KPIs",
        icon: <LayoutDashboard className="h-4 w-4 text-emerald-500" />,
        run: () => onNavigateTab("overview"),
      },
      {
        id: "nav-consult",
        label: "Open Consult & Rx Workspace",
        hint: "Write prescription",
        icon: <Stethoscope className="h-4 w-4 text-sky-500" />,
        run: () => onNavigateTab("consult"),
      },
      {
        id: "nav-patients",
        label: "Browse Patient Directory",
        hint: `${patients.length} patients`,
        icon: <Users className="h-4 w-4 text-violet-500" />,
        run: () => onNavigateTab("patients"),
      },
      {
        id: "nav-appointments",
        label: "View Appointments",
        hint: "Schedule",
        icon: <CalendarDays className="h-4 w-4 text-amber-500" />,
        run: () => onNavigateTab("appointments"),
      },
      {
        id: "nav-portfolio",
        label: "Edit Clinic Portfolio & Photos",
        hint: "Personal page",
        icon: <Globe className="h-4 w-4 text-cyan-500" />,
        run: () => onNavigateTab("portfolio"),
      },
      {
        id: "nav-settings",
        label: "Clinic Profile & Required Fields",
        hint: "Customize",
        icon: <Settings className="h-4 w-4 text-emerald-500" />,
        run: () => onNavigateTab("settings"),
      },
      {
        id: "ext-public",
        label: "Open Public Booking Page",
        hint: `/c/${clinic.slug}`,
        icon: <ExternalLink className="h-4 w-4 text-muted-foreground" />,
        run: () => window.open(`/c/${clinic.slug}`, "_blank"),
      },
      {
        id: "ext-tv",
        label: "Open Waiting Room Queue TV",
        hint: `/queue/${clinic.slug}`,
        icon: <Tv className="h-4 w-4 text-muted-foreground" />,
        run: () => window.open(`/queue/${clinic.slug}`, "_blank"),
      },
    ],
    [clinic.slug, onNavigateTab, patients.length]
  );

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filteredActions = actions.filter(
    (a) =>
      !q ||
      a.label.toLowerCase().includes(q) ||
      a.hint.toLowerCase().includes(q)
  );
  const filteredPatients = patients
    .filter(
      (p) =>
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    )
    .slice(0, 5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search patient name / phone..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {filteredPatients.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Start Consult for Patient
              </p>
              {filteredPatients.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    onOpenConsult(p.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                >
                  <span className="font-medium">{p.fullName}</span>
                  <span className="text-xs text-muted-foreground">{p.phone}</span>
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Quick Actions
            </p>
            {filteredActions.map((act) => (
              <button
                key={act.id}
                onClick={() => {
                  act.run();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
              >
                {act.icon}
                <span className="flex-1 font-medium">{act.label}</span>
                <span className="text-xs text-muted-foreground">{act.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
