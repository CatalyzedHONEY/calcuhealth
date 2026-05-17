"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileText,
  Settings,
  Bell,
  Search,
  TrendingUp,
  Clock,
  Activity,
  ChevronRight,
  Menu,
  X,
  HeartPulse,
  FlaskConical,
  Pill,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
}

interface StatCard {
  label: string;
  value: string;
  change: string;
  positive: boolean;
  icon: React.ReactNode;
}

interface Patient {
  name: string;
  initials: string;
  condition: string;
  time: string;
  status: "Confirmed" | "Pending" | "Completed";
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const navItems: NavItem[] = [
  { label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" />, active: true },
  { label: "Patients", icon: <Users className="w-4 h-4" /> },
  { label: "Appointments", icon: <CalendarDays className="w-4 h-4" /> },
  { label: "Lab Reports", icon: <FlaskConical className="w-4 h-4" /> },
  { label: "Prescriptions", icon: <Pill className="w-4 h-4" /> },
  { label: "Records", icon: <FileText className="w-4 h-4" /> },
];

const stats: StatCard[] = [
  {
    label: "Total Patients",
    value: "2,841",
    change: "+12% this month",
    positive: true,
    icon: <Users className="w-4 h-4" />,
  },
  {
    label: "Today's Appointments",
    value: "38",
    change: "+4 from yesterday",
    positive: true,
    icon: <CalendarDays className="w-4 h-4" />,
  },
  {
    label: "Avg. Wait Time",
    value: "14 min",
    change: "-3 min improved",
    positive: true,
    icon: <Clock className="w-4 h-4" />,
  },
  {
    label: "Critical Cases",
    value: "6",
    change: "+2 since morning",
    positive: false,
    icon: <Activity className="w-4 h-4" />,
  },
];

const patients: Patient[] = [
  { name: "Sarah Okonkwo", initials: "SO", condition: "Cardiology", time: "09:00 AM", status: "Confirmed" },
  { name: "James Merritt", initials: "JM", condition: "Neurology", time: "09:45 AM", status: "Completed" },
  { name: "Priya Nair", initials: "PN", condition: "Pediatrics", time: "10:30 AM", status: "Pending" },
  { name: "Carlos Ruiz", initials: "CR", condition: "Orthopedics", time: "11:15 AM", status: "Confirmed" },
  { name: "Aiko Tanaka", initials: "AT", condition: "Dermatology", time: "12:00 PM", status: "Pending" },
];

const statusColors: Record<Patient["status"], string> = {
  Confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300",
  Pending: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300",
  Completed: "bg-muted text-muted-foreground border-border",
};

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {/* Overlay (mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-30 h-full w-60 bg-background border-r border-border flex flex-col
          transition-transform duration-200
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0 lg:static lg:z-auto
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-[#0F6E56] flex items-center justify-center flex-shrink-0">
            <HeartPulse className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-base tracking-tight text-foreground">
            Meridian Health
          </span>
          <button
            className="ml-auto lg:hidden text-muted-foreground hover:text-foreground"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 mb-3 font-medium">
            Main Menu
          </p>
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left
                ${
                  item.active
                    ? "bg-[#0F6E56]/10 text-[#0F6E56] font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              `}
            >
              {item.icon}
              {item.label}
              {item.active && (
                <ChevronRight className="w-3.5 h-3.5 ml-auto text-[#0F6E56]" />
              )}
            </button>
          ))}

          <Separator className="my-3" />

          <p className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 mb-3 font-medium">
            System
          </p>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors text-left">
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </nav>

        {/* Doctor Profile */}
        <div className="px-3 py-4 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-[#0F6E56]/10 text-[#0F6E56] text-xs font-medium">
                DR
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">Dr. Rachel Nwosu</p>
              <p className="text-xs text-muted-foreground truncate">Cardiologist</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Top Navbar ───────────────────────────────────────────────────────────────

function Navbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="h-14 border-b border-border bg-background flex items-center px-4 gap-4 sticky top-0 z-10">
      <button
        className="lg:hidden text-muted-foreground hover:text-foreground"
        onClick={onMenuClick}
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Search */}
      <div className="flex items-center gap-2 bg-muted/60 border border-border rounded-lg px-3 py-1.5 flex-1 max-w-sm">
        <Search className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        <input
          type="text"
          placeholder="Search patients, records…"
          className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none w-full"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Notification */}
        <Button variant="ghost" size="icon" className="relative w-9 h-9">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#0F6E56] rounded-full" />
        </Button>

        {/* Avatar */}
        <Avatar className="w-8 h-8 cursor-pointer">
          <AvatarFallback className="bg-[#0F6E56]/10 text-[#0F6E56] text-xs font-medium">
            DR
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}

// ─── Stat Cards ───────────────────────────────────────────────────────────────

function StatCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((s) => (
        <Card key={s.label} className="rounded-xl border-border shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {s.label}
              </p>
              <div className="w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                {s.icon}
              </div>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-foreground mb-1">
              {s.value}
            </p>
            <p
              className={`text-xs flex items-center gap-1 ${
                s.positive ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              {s.change}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ─── Appointments Table ───────────────────────────────────────────────────────

function AppointmentsTable() {
  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="px-6 py-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-foreground">
          Today's Appointments
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-[#1D9E75] hover:text-[#0F6E56] h-auto py-1"
        >
          View all
        </Button>
      </CardHeader>
      <Separator />
      <CardContent className="p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left text-xs text-muted-foreground font-medium px-6 py-3">Patient</th>
              <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3 hidden sm:table-cell">Department</th>
              <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3 hidden md:table-cell">Time</th>
              <th className="text-left text-xs text-muted-foreground font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p, i) => (
              <tr
                key={p.name}
                className={`transition-colors hover:bg-muted/30 ${
                  i !== patients.length - 1 ? "border-b border-border/60" : ""
                }`}
              >
                <td className="px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-7 h-7 flex-shrink-0">
                      <AvatarFallback className="bg-[#0F6E56]/10 text-[#0F6E56] text-[10px] font-medium">
                        {p.initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-foreground text-sm">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-muted-foreground hidden sm:table-cell">
                  {p.condition}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground hidden md:table-cell">
                  {p.time}
                </td>
                <td className="px-4 py-3.5">
                  <Badge
                    variant="outline"
                    className={`text-[11px] font-medium px-2 py-0.5 ${statusColors[p.status]}`}
                  >
                    {p.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

// ─── Quick Actions ────────────────────────────────────────────────────────────

function QuickActions() {
  const actions = [
    { label: "New Appointment", icon: <CalendarDays className="w-4 h-4" />, primary: true },
    { label: "Add Patient", icon: <Users className="w-4 h-4" /> },
    { label: "Lab Request", icon: <FlaskConical className="w-4 h-4" /> },
    { label: "E-Prescription", icon: <Pill className="w-4 h-4" /> },
  ];

  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-sm font-semibold text-foreground">Quick Actions</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="p-4 flex flex-col gap-2">
        {actions.map((a) => (
          <Button
            key={a.label}
            variant={a.primary ? "default" : "outline"}
            className={`w-full justify-start gap-2 text-sm h-9 ${
              a.primary
                ? "bg-[#0F6E56] hover:bg-[#085041] text-white border-0"
                : "text-foreground"
            }`}
          >
            {a.icon}
            {a.label}
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}

// ─── Recent Activity ──────────────────────────────────────────────────────────

function RecentActivity() {
  const activities = [
    { text: "Lab report uploaded for James Merritt", time: "2 min ago", icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { text: "Prescription issued to Priya Nair", time: "18 min ago", icon: <Pill className="w-3.5 h-3.5" /> },
    { text: "New patient Carlos Ruiz registered", time: "1 hr ago", icon: <Users className="w-3.5 h-3.5" /> },
    { text: "Appointment rescheduled for Sarah Okonkwo", time: "2 hr ago", icon: <CalendarDays className="w-3.5 h-3.5" /> },
  ];

  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-sm font-semibold text-foreground">Recent Activity</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="p-4 space-y-3">
        {activities.map((a, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center text-muted-foreground flex-shrink-0 mt-0.5">
              {a.icon}
            </div>
            <div>
              <p className="text-sm text-foreground leading-snug">{a.text}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{a.time}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function ClinicDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-muted/30 overflow-hidden font-sans">

      {/* Sidebar */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Navbar */}
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">

          {/* Page Header */}
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Good morning, Dr. Nwosu 👋
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Here's what's happening at your clinic today.
            </p>
          </div>

          {/* Stats */}
          <StatCards />

          {/* Bottom Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Appointments Table — takes 2 cols */}
            <div className="lg:col-span-2">
              <AppointmentsTable />
            </div>

            {/* Right column */}
            <div className="flex flex-col gap-4">
              <QuickActions />
              <RecentActivity />
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}
