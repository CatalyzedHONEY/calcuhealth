import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChevronRight,
  Copy,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Stethoscope,
  Tv,
  Users,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { CommandPalette } from "@/components/CommandPalette";
import { ThemeToggle } from "@/components/ThemeProvider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppointmentsTab } from "@/features/dashboard/components/AppointmentsTab";
import { ClinicSetupTab } from "@/features/dashboard/components/ClinicSetupTab";
import { ConsultationTab } from "@/features/dashboard/components/ConsultationTab";
import { OverviewTab } from "@/features/dashboard/components/OverviewTab";
import { PatientsTab } from "@/features/dashboard/components/PatientsTab";
import { PortfolioTab } from "@/features/dashboard/components/PortfolioTab";
import { useClinicWorkspace } from "@/hooks/useClinicWorkspace";
import { signOut } from "@/lib/calcuhealth-store";
import type { PrescriptionItem } from "@/types/calcuhealth";
import { toast } from "sonner";

type DashboardTab =
  | "overview"
  | "consult"
  | "patients"
  | "appointments"
  | "portfolio"
  | "settings";

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    user,
    clinic,
    patients,
    appointments,
    queue,
    consultations,
    loading,
  } = useClinicWorkspace();

  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [consultTarget, setConsultTarget] = useState<{
    patientId?: string;
    queueItemId?: string;
    appointmentId?: string;
    repeatRx?: PrescriptionItem[];
  }>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openConsult = (
    patientId: string,
    queueItemId?: string,
    appointmentId?: string,
    repeatRx?: PrescriptionItem[]
  ) => {
    setConsultTarget({ patientId, queueItemId, appointmentId, repeatRx });
    setActiveTab("consult");
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const copyBookingLink = async () => {
    if (!clinic) return;
    const url = `${window.location.origin}/c/${clinic.slug}`;
    await navigator.clipboard.writeText(url);
    toast.success("Public booking link copied!");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading CalcuHEALTH cockpit...
      </div>
    );
  }

  if (!clinic || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <p className="text-sm text-muted-foreground">
          No clinic workspace found for your session.
        </p>
        <Button className="mt-4" asChild>
          <Link to="/signup">Create Clinic Workspace</Link>
        </Button>
      </div>
    );
  }

  const activeQueueCount = queue.filter(
    (q) => !["completed", "cancelled", "no_show"].includes(q.status)
  ).length;

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: "overview",
      label: "Command Center",
      icon: <LayoutDashboard className="h-4 w-4" />,
      badge: activeQueueCount || undefined,
    },
    {
      id: "consult",
      label: "Consult & Rx",
      icon: <Stethoscope className="h-4 w-4" />,
    },
    {
      id: "patients",
      label: "Patients",
      icon: <Users className="h-4 w-4" />,
      badge: patients.length || undefined,
    },
    {
      id: "appointments",
      label: "Appointments",
      icon: <CalendarDays className="h-4 w-4" />,
    },
    {
      id: "portfolio",
      label: "Clinic Portfolio",
      icon: <Globe className="h-4 w-4" />,
    },
    {
      id: "settings",
      label: "Clinic & Fields",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  const initials = clinic.doctorName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        clinic={clinic}
        patients={patients}
        onNavigateTab={setActiveTab}
        onOpenConsult={(pid) => openConsult(pid)}
      />

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col border-r border-border/70 bg-sidebar transition-transform duration-200 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:static lg:translate-x-0`}
      >
        <div className="flex h-14 items-center justify-between border-b border-border/60 px-4">
          <BrandMark compact />
          <button
            className="text-muted-foreground lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-border/60 px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-foreground">
              {clinic.name}
            </p>
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" title="Published" />
          </div>
          <p className="truncate text-[11px] text-muted-foreground">
            {clinic.specialty} · {clinic.city || "Online"}
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all ${
                  active
                    ? "bg-emerald-500/15 font-semibold text-emerald-500"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <span>{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
                {active && <ChevronRight className="h-3.5 w-3.5 text-emerald-500" />}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-border/60 p-3">
          <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/50 px-3 py-2.5">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-emerald-500/15 text-xs font-bold text-emerald-500">
                {initials || "DR"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{clinic.doctorName}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {clinic.qualifications || user.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Sign out"
              className="text-muted-foreground transition-colors hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-xl sm:px-6 print:hidden">
          <div className="flex items-center gap-3">
            <button
              className="text-muted-foreground lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted sm:w-64"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1 text-left">Search patients or jump...</span>
              <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium sm:inline-block">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="hidden border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-500 md:inline-flex"
            >
              /c/{clinic.slug}
            </Badge>
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={copyBookingLink}>
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              <span className="hidden sm:inline">Copy Link</span>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/queue/${clinic.slug}`} target="_blank">
                <Tv className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                <span className="hidden sm:inline">Queue TV</span>
              </Link>
            </Button>
            <Button
              size="sm"
              className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
              asChild
            >
              <Link to={`/c/${clinic.slug}`} target="_blank">
                <span className="hidden sm:inline">My Portfolio</span>
                <ExternalLink className="h-3.5 w-3.5 sm:ml-1.5" />
              </Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-void-grid px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-7xl">
            {activeTab === "overview" && (
              <OverviewTab
                clinic={clinic}
                patients={patients}
                appointments={appointments}
                queue={queue}
                consultations={consultations}
                onOpenConsult={openConsult}
                onNavigateTab={(t) => setActiveTab(t as DashboardTab)}
              />
            )}
            {activeTab === "consult" && (
              <ConsultationTab
                key={`${consultTarget.patientId ?? "default"}-${consultTarget.queueItemId ?? ""}-${consultTarget.repeatRx?.length ?? 0}`}
                clinic={clinic}
                patients={patients}
                consultations={consultations}
                initialPatientId={consultTarget.patientId}
                initialQueueItemId={consultTarget.queueItemId}
                initialAppointmentId={consultTarget.appointmentId}
                initialMedicines={consultTarget.repeatRx}
              />
            )}
            {activeTab === "patients" && (
              <PatientsTab
                clinic={clinic}
                patients={patients}
                consultations={consultations}
                onOpenConsult={openConsult}
              />
            )}
            {activeTab === "appointments" && (
              <AppointmentsTab
                clinic={clinic}
                patients={patients}
                appointments={appointments}
              />
            )}
            {activeTab === "portfolio" && <PortfolioTab key={clinic.id} clinic={clinic} />}
            {activeTab === "settings" && <ClinicSetupTab clinic={clinic} />}
          </div>
        </main>
      </div>
    </div>
  );
}
