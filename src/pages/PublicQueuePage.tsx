import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, Radio, Users } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getClinicBySlug, listQueue, subscribeStore } from "@/lib/calcuhealth-store";
import type { Clinic, QueueItem } from "@/types/calcuhealth";

export default function PublicQueuePage() {
  const { slug = "" } = useParams();
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowText, setNowText] = useState(() =>
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setNowText(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const c = await getClinicBySlug(slug);
        setClinic(c);
        if (c) {
          const items = await listQueue(c.id);
          setQueue(items);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
    return subscribeStore(load);
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading live queue...
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-semibold">Queue not found</h1>
        <Button className="mt-4" asChild>
          <Link to="/">Back to CalcuHEALTH</Link>
        </Button>
      </div>
    );
  }

  const consulting = queue.find((q) => q.status === "consulting");
  const called = queue.filter((q) => q.status === "called" || q.status === "checked_in");
  const waiting = queue.filter((q) => q.status === "waiting");

  const maskName = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[1][0]}.`;
  };

  return (
    <div className="min-h-screen bg-background bg-grid-pattern text-foreground">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-2.5">
            <Badge
              variant="outline"
              className="border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
            >
              <Radio className="mr-1.5 h-3 w-3 animate-pulse" />
              Live · {nowText}
            </Badge>
            <ThemeToggle />
            <Button variant="outline" size="sm" asChild>
              <Link to={`/c/${clinic.slug}`}>
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Book Slot
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {clinic.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {clinic.doctorName} · {clinic.specialty} · Waiting Room Display
            </p>
          </div>
        </div>

        {/* Cinema-grade Now Consulting Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 via-card to-card p-8 shadow-2xl shadow-emerald-950/15">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-500">
                <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                Now Consulting
              </div>
              <p className="tabular-nums mt-2 text-5xl font-bold tracking-tight sm:text-6xl">
                {consulting ? `Token #${consulting.tokenNumber}` : "Room Ready"}
              </p>
              <p className="mt-1 text-lg font-medium text-muted-foreground">
                {consulting ? maskName(consulting.patientName) : "Ready for next patient"}
              </p>
            </div>

            <div className="flex gap-8 rounded-2xl border border-border/70 bg-background/70 px-6 py-4 backdrop-blur-md">
              <div>
                <p className="tabular-nums text-3xl font-bold">
                  {waiting.length + called.length}
                </p>
                <p className="text-xs text-muted-foreground">In Queue</p>
              </div>
              <div className="w-px bg-border" />
              <div>
                <p className="tabular-nums text-3xl font-bold text-emerald-500">
                  ~{(waiting.length + called.length) * clinic.slotDurationMins}m
                </p>
                <p className="text-xs text-muted-foreground">Est. Wait</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
            <CardHeader className="border-b border-border/60 pb-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Clock className="h-4 w-4 text-emerald-500" />
                Next Up / Checked In
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 p-5">
              {called.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No patients called yet.
                </p>
              ) : (
                called.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3"
                  >
                    <div>
                      <span className="tabular-nums font-bold text-emerald-500">
                        Token #{item.tokenNumber}
                      </span>
                      <span className="ml-3 text-sm font-medium">
                        {maskName(item.patientName)}
                      </span>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {item.status.replace("_", " ")}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
            <CardHeader className="border-b border-border/60 pb-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Users className="h-4 w-4 text-muted-foreground" />
                Waiting Line
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 p-5">
              {waiting.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  Waiting line is empty.
                </p>
              ) : (
                waiting.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-border/70 px-4 py-3"
                  >
                    <div>
                      <span className="tabular-nums font-semibold">
                        Token #{item.tokenNumber}
                      </span>
                      <span className="ml-3 text-sm text-muted-foreground">
                        {maskName(item.patientName)}
                      </span>
                    </div>
                    <span className="tabular-nums text-xs text-muted-foreground">
                      ~{(idx + 1) * clinic.slotDurationMins}m
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
