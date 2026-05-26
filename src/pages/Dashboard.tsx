"use client";

import { StatusActions } from "../features/appointments/components/StatusActions"

import {
  AppointmentForm
}
from "@/features/appointments/components/AppointmentForm"

import { useEffect } from "react"

import { createAppointment } from "../services/appointments/appointments.service"

import { useDashboard } from "../hooks/useDashboard"

import { useState } from "react";
import { useNavigate } from "react-router-dom";


import { useUpdateAppointment }
from "../hooks/useUpdateAppointment"

import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Sparkles,
  BarChart3,
  CreditCard,
  Settings,
  Bell,
  Search,
  LogOut,
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  Clock,
  ChevronRight,
  Menu,
  X,
  HeartPulse,
  FlaskConical,
  Pill,
  Brain,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  Zap,
  Shield,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface StatCard {
  label: string;
  value: string;
  delta: string;
  positive: boolean;
  icon: React.ReactNode;
  accent: string;
}

interface Patient {
  id: string;
  name: string;
  initials: string;
  age: number;
  department: string;
  lastVisit: string;
  status: "Active" | "Stable" | "Critical" | "Discharged";
  avatarColor: string;
}

interface Appointment {
  id: string;
  patient: string;
  initials: string;
  time: string;
  department: string;
  type: "In-person" | "Telemedicine";
  doctor: string;
  avatarColor: string;
}

interface AiInsight {
  id: string;
  type: "warning" | "success" | "info";
  title: string;
  description: string;
  time: string;
}

interface ActivityItem {
  id: string;
  icon: React.ReactNode;
  text: string;
  sub: string;
  time: string;
}

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "patients", label: "Patients", icon: <Users className="h-4 w-4" />, badge: 3 },
  { id: "appointments", label: "Appointments", icon: <CalendarDays className="h-4 w-4" /> },
  { id: "ai-assistant", label: "AI Assistant", icon: <Brain className="h-4 w-4" /> },
  { id: "analytics", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
  { id: "billing", label: "Billing", icon: <CreditCard className="h-4 w-4" /> },
];

const STAT_CARDS = [
  {
    label: "Total Patients",
    delta: "+8.2% this month",
    positive: true,
    icon: <Users className="h-4 w-4" />,
    accent: "emerald",
  },
  {
    label: "Monthly Revenue",
    delta: "+14.5% vs last month",
    positive: true,
    icon: <DollarSign className="h-4 w-4" />,
    accent: "violet",
  },
  {
    label: "Active Appointments",
    delta: "+6 from yesterday",
    positive: true,
    icon: <CalendarDays className="h-4 w-4" />,
    accent: "sky",
  },
  {
    label: "Critical Cases",
    delta: "+2 since morning",
    positive: false,
    icon: <Activity className="h-4 w-4" />,
    accent: "rose",
  },
] as const


const PATIENTS: Patient[] = [
  { id: "p1", name: "Sarah Okonkwo", initials: "SO", age: 34, department: "Cardiology", lastVisit: "Today, 09:00", status: "Active", avatarColor: "bg-emerald-500/10 text-emerald-600" },
  { id: "p2", name: "James Merritt", initials: "JM", age: 58, department: "Neurology", lastVisit: "Today, 09:45", status: "Stable", avatarColor: "bg-sky-500/10 text-sky-600" },
  { id: "p3", name: "Priya Nair", initials: "PN", age: 8, department: "Pediatrics", lastVisit: "Today, 10:30", status: "Stable", avatarColor: "bg-violet-500/10 text-violet-600" },
  { id: "p4", name: "Carlos Ruiz", initials: "CR", age: 47, department: "Orthopedics", lastVisit: "Yesterday", status: "Active", avatarColor: "bg-orange-500/10 text-orange-600" },
  { id: "p5", name: "Aiko Tanaka", initials: "AT", age: 29, department: "Dermatology", lastVisit: "Yesterday", status: "Discharged", avatarColor: "bg-pink-500/10 text-pink-600" },
  { id: "p6", name: "Elias Nakamura", initials: "EN", age: 71, department: "Geriatrics", lastVisit: "2 days ago", status: "Critical", avatarColor: "bg-rose-500/10 text-rose-600" },
];

const APPOINTMENTS: Appointment[] = [
  { id: "a1", patient: "Sarah Okonkwo", initials: "SO", time: "10:00 AM", department: "Cardiology", type: "In-person", doctor: "Dr. Patel", avatarColor: "bg-emerald-500/10 text-emerald-600" },
  { id: "a2", patient: "Liam Foster", initials: "LF", time: "10:45 AM", department: "General Medicine", type: "Telemedicine", doctor: "Dr. Nwosu", avatarColor: "bg-sky-500/10 text-sky-600" },
  { id: "a3", patient: "Maria Costa", initials: "MC", time: "11:30 AM", department: "Endocrinology", type: "In-person", doctor: "Dr. Huang", avatarColor: "bg-violet-500/10 text-violet-600" },
  { id: "a4", patient: "Kwame Asante", initials: "KA", time: "12:15 PM", department: "Pulmonology", type: "In-person", doctor: "Dr. Patel", avatarColor: "bg-amber-500/10 text-amber-600" },
  { id: "a5", patient: "Nina Petrova", initials: "NP", time: "01:00 PM", department: "Rheumatology", type: "Telemedicine", doctor: "Dr. Nwosu", avatarColor: "bg-pink-500/10 text-pink-600" },
];

const AI_INSIGHTS: AiInsight[] = [
  {
    id: "ai1",
    type: "warning",
    title: "Elevated readmission risk",
    description: "Elias Nakamura (71, Geriatrics) shows 82% readmission probability within 30 days. Review discharge plan.",
    time: "Just now",
  },
  {
    id: "ai2",
    type: "success",
    title: "Optimal scheduling detected",
    description: "Wednesday afternoon has 34% lower no-show rates. AI recommends prioritising complex cases then.",
    time: "12 min ago",
  },
  {
    id: "ai3",
    type: "info",
    title: "Drug interaction alert",
    description: "Potential moderate interaction flagged for Carlos Ruiz's updated prescription. Manual review advised.",
    time: "38 min ago",
  },
];

const ACTIVITY: ActivityItem[] = [
  { id: "ac1", icon: <FlaskConical className="h-3.5 w-3.5" />, text: "Lab results uploaded", sub: "James Merritt · Neurology", time: "3 min ago" },
  { id: "ac2", icon: <Pill className="h-3.5 w-3.5" />, text: "Prescription issued", sub: "Priya Nair · Pediatrics", time: "21 min ago" },
  { id: "ac3", icon: <Users className="h-3.5 w-3.5" />, text: "New patient registered", sub: "Maria Costa · Endocrinology", time: "1 hr ago" },
  { id: "ac4", icon: <CalendarDays className="h-3.5 w-3.5" />, text: "Appointment rescheduled", sub: "Sarah Okonkwo · Cardiology", time: "2 hr ago" },
  { id: "ac5", icon: <Shield className="h-3.5 w-3.5" />, text: "Insurance pre-auth approved", sub: "Kwame Asante · Pulmonology", time: "3 hr ago" },
];

// ─── Status Config ──────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<Patient["status"], { label: string; className: string }> = {
  Active:     { label: "Active",     className: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  Stable:     { label: "Stable",     className: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300" },
  Critical:   { label: "Critical",   className: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300" },
  Discharged: { label: "Discharged", className: "border-border bg-muted text-muted-foreground" },
};

const INSIGHT_CONFIG = {
  warning: { icon: <AlertCircle className="h-4 w-4 text-amber-500" />, bar: "bg-amber-400" },
  success: { icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, bar: "bg-emerald-400" },
  info:    { icon: <Zap className="h-4 w-4 text-sky-500" />,            bar: "bg-sky-400" },
};

const ACCENT_MAP: Record<string, { ring: string; bg: string; text: string }> = {
  emerald: { ring: "ring-emerald-500/20", bg: "bg-emerald-500/10", text: "text-emerald-600" },
  violet:  { ring: "ring-violet-500/20",  bg: "bg-violet-500/10",  text: "text-violet-600"  },
  sky:     { ring: "ring-sky-500/20",     bg: "bg-sky-500/10",     text: "text-sky-600"     },
  rose:    { ring: "ring-rose-500/20",    bg: "bg-rose-500/10",    text: "text-rose-600"    },
};

// ─── Sidebar ───────────────────────────────────────────────────────────────────

interface SidebarProps {
  active: string;
  onSelect: (id: string) => void;
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
}

function Sidebar({ active, onSelect, open, onClose, onLogout }: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[220px] flex-col border-r border-border bg-background transition-transform duration-200 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"} lg:static lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex h-14 items-center gap-2.5 border-b border-border px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 shadow-sm shadow-emerald-600/30">
            <HeartPulse className="h-3.5 w-3.5 text-white" strokeWidth={2.2} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-foreground">Clinic OS</span>
          <button
            className="ml-auto text-muted-foreground hover:text-foreground lg:hidden"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
            Workspace
          </p>

          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { onSelect(item.id); onClose(); }}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all duration-150 text-left
                  ${isActive
                    ? "bg-emerald-600/10 font-medium text-emerald-700 dark:text-emerald-400"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
              >
                <span className={isActive ? "text-emerald-600" : ""}>{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
                {isActive && <ChevronRight className="h-3.5 w-3.5 text-emerald-600" />}
              </button>
            );
          })}

          <div className="pt-2">
            <Separator className="mb-3" />
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
              Account
            </p>
            <button className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-all hover:bg-muted hover:text-foreground text-left">
              <Settings className="h-4 w-4" />
              Settings
            </button>
          </div>
        </nav>

        {/* User */}
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarFallback className="bg-emerald-500/10 text-[12px] font-medium text-emerald-700">
                RN
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">Dr. Rachel Nwosu</p>
              <p className="truncate text-[11px] text-muted-foreground">Chief of Medicine</p>
            </div>
            <button
              onClick={onLogout}
              aria-label="Sign out"
              className="text-muted-foreground transition-colors hover:text-destructive"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Navbar ────────────────────────────────────────────────────────────────────

interface NavbarProps {
  onMenuClick: () => void;
}

function Navbar({ onMenuClick }: NavbarProps) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <button
        className="text-muted-foreground transition-colors hover:text-foreground lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 max-w-sm">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          placeholder="Search patients, appointments…"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          aria-label="Search"
        />
        <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
          ⌘K
        </kbd>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Button variant="ghost" size="icon" className="relative h-9 w-9" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-background" />
        </Button>

        <div className="h-5 w-px bg-border mx-1" />

        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8 cursor-pointer">
            <AvatarFallback className="bg-emerald-500/10 text-[12px] font-medium text-emerald-700">
              RN
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block">
            <p className="text-[13px] font-medium leading-none text-foreground">Dr. Nwosu</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Chief of Medicine</p>
          </div>
        </div>
      </div>
    </header>
  );
}

// ─── Stat Cards ────────────────────────────────────────────────────────────────

interface StatCardsProps {
  loading: boolean
  values: string[]
}

function StatCards({
  loading,
  values
}: StatCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {STAT_CARDS.map((card, index) => {
        const accent = ACCENT_MAP[card.accent];

        return (
          <Card
            key={card.label}
            className="group relative overflow-hidden rounded-xl border-border shadow-none transition-shadow duration-200 hover:shadow-md hover:shadow-black/5"
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ring-1 ${accent.bg} ${accent.text} ${accent.ring}`}
                >
                  {card.icon}
                </div>

                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>

              <div className="mt-4">
                <p className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">
                  {card.label}
                </p>

                <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                  {loading ? "..." : values[index]}
                </p>

                <p
                  className={`mt-1.5 flex items-center gap-1 text-xs ${
                    card.positive
                      ? "text-emerald-600"
                      : "text-rose-500"
                  }`}
                >
                  {card.positive
                    ? <TrendingUp className="h-3 w-3" />
                    : <TrendingDown className="h-3 w-3" />}

                  {card.delta}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
// ─── Recent Patients ────────────────────────────────────────────────────────────

function RecentPatients() {
  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="flex flex-row items-center justify-between px-6 py-4">
        <CardTitle className="text-sm font-semibold text-foreground">Recent Patients</CardTitle>
        <Button variant="ghost" size="sm" className="h-auto gap-1 py-1 text-[12px] text-emerald-600 hover:text-emerald-700">
          View all <ChevronRight className="h-3 w-3" />
        </Button>
      </CardHeader>
      <Separator />
      <CardContent className="p-0">
        <div className="divide-y divide-border/60">
          {PATIENTS.map((patient) => {
            const s = STATUS_CONFIG[patient.status];
            return (
              <div
                key={patient.id}
                className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-muted/30"
              >
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className={`text-[11px] font-semibold ${patient.avatarColor}`}>
                    {patient.initials}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium text-foreground">{patient.name}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {patient.age}y · {patient.department}
                  </p>
                </div>

                <div className="hidden flex-col items-end gap-1 sm:flex">
                  <Badge variant="outline" className={`text-[11px] font-medium ${s.className}`}>
                    {s.label}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">{patient.lastVisit}</span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Upcoming Appointments ──────────────────────────────────────────────────────

function UpcomingAppointments() {
  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="flex flex-row items-center justify-between px-6 py-4">
        <CardTitle className="text-sm font-semibold text-foreground">Upcoming Appointments</CardTitle>
        <Button variant="ghost" size="sm" className="h-auto gap-1 py-1 text-[12px] text-emerald-600 hover:text-emerald-700">
          View all <ChevronRight className="h-3 w-3" />
        </Button>
      </CardHeader>
      <Separator />
      <CardContent className="p-0">
        <div className="divide-y divide-border/60">
          {APPOINTMENTS.map((appt) => (
            <div
              key={appt.id}
              className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-muted/30"
            >
              <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-muted/60 py-1.5">
                <Clock className="mb-0.5 h-3 w-3 text-muted-foreground" />
                <span className="text-[11px] font-semibold text-foreground">{appt.time}</span>
              </div>

              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className={`text-[11px] font-semibold ${appt.avatarColor}`}>
                  {appt.initials}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium text-foreground">{appt.patient}</p>
                <p className="text-[12px] text-muted-foreground">
                  {appt.department} · {appt.doctor}
                </p>
              </div>

              <Badge
                variant="outline"
                className={`hidden shrink-0 text-[11px] font-medium sm:inline-flex ${
                  appt.type === "Telemedicine"
                    ? "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300"
                    : "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300"
                }`}
              >
                {appt.type}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── AI Insights Panel ──────────────────────────────────────────────────────────

function AiInsightsPanel() {
  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="flex flex-row items-center gap-2 px-5 py-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10">
          <Sparkles className="h-4 w-4 text-emerald-600" />
        </div>
        <CardTitle className="text-sm font-semibold text-foreground">AI Insights</CardTitle>
        <Badge variant="outline" className="ml-auto border-emerald-200 bg-emerald-50 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          Live
        </Badge>
      </CardHeader>
      <Separator />
      <CardContent className="space-y-3 p-4">
        {AI_INSIGHTS.map((insight) => {
          const cfg = INSIGHT_CONFIG[insight.type];
          return (
            <div
              key={insight.id}
              className="group flex gap-3 rounded-lg border border-border/60 bg-muted/20 p-3.5 transition-colors hover:bg-muted/40"
            >
              <div className={`mt-0.5 h-full w-0.5 shrink-0 rounded-full ${cfg.bar}`} />
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  {cfg.icon}
                  <p className="text-[13px] font-medium text-foreground">{insight.title}</p>
                </div>
                <p className="text-[12px] leading-relaxed text-muted-foreground">
                  {insight.description}
                </p>
                <p className="text-[11px] text-muted-foreground/60">{insight.time}</p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ─── Activity Feed ──────────────────────────────────────────────────────────────

function ActivityFeed() {
  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-sm font-semibold text-foreground">Activity Feed</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="p-4 space-y-1">
        {ACTIVITY.map((item, idx) => (
          <div key={item.id}>
            <div className="flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/30">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                {item.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-foreground">{item.text}</p>
                <p className="text-[12px] text-muted-foreground">{item.sub}</p>
              </div>
              <span className="shrink-0 text-[11px] text-muted-foreground/60">{item.time}</span>
            </div>
            {idx < ACTIVITY.length - 1 && (
              <div className="ml-5 w-px h-3 bg-border/40 ml-[22px]" />
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// ─── Dashboard Page ─────────────────────────────────────────────────────────────

export default function Dashboard() {
  const navigate = useNavigate();

  const {
    update,
    loading: workflowLoading,
    error: workflowError
  } = useUpdateAppointment();

  const {
    data,
    loading: dashboardLoading,
    refresh
  } = useDashboard();

  // ← INSERT HERE
  const dashboardStats = [
    `${data?.doctorLoad ?? 0}%`,
    String(data?.upcomingCount ?? 0),
    String(data?.todayAppointments ?? 0),
    String(data?.queueCount ?? 0),
  ];

  const [activeNav, setActiveNav] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/", { replace: true });
  };

  async function testAppointmentService() {
  try {

    const result =
      await createAppointment({

        tenantId:
          "e8b71fd2-8377-4af6-b29a-49a914d07a0a",

        patientId:
          "06611b89-deea-4723-98fe-33f334647bd2",

        doctorId:
          "e4cb8b42-a1e4-424a-8a0b-591b3f8e1fa6",

        startAt:
          new Date().toISOString(),

        endAt:
          new Date(
            Date.now()
            + 30 * 60000
          ).toISOString(),

        reason:
          "Service layer test"
      })

    console.log(result)

  } catch (error) {
    console.error(error)
  }
}



//useEffect(() => {
//  testAppointmentService()
//}, [])

  return (
    <div className="flex h-screen overflow-hidden bg-muted/20">
      <Sidebar
        active={activeNav}
        onSelect={setActiveNav}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-7xl space-y-6">
            <AppointmentForm />
            <StatusActions
              status="scheduled"
              onMove={async (next) => {

                try {
              
                  alert(
              
                    `Move to ${next} clicked`
              
                  )
              
                }
              
                catch (
              
                  err
              
                ) {
              
                  console.error(
              
                    err
              
                  )
              
                }
              
              }}
            />

            {/* Page header */}
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Good morning, Dr. Nwosu 👋
              </h1>
              <p className="mt-0.5 text-[13.5px] text-muted-foreground">
                Monday, {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} · All systems operational
              </p>
            </div>

            {/* Stats */}
            <StatCards
              loading={dashboardLoading}
              values={dashboardStats}
            />

            {/* Main grid */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              {/* Left: Patients + Appointments */}
              <div className="space-y-4 xl:col-span-2">
                <RecentPatients />
                <UpcomingAppointments />
              </div>

              {/* Right: AI Insights + Activity */}
              <div className="space-y-4">
                <AiInsightsPanel />
                <ActivityFeed />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}