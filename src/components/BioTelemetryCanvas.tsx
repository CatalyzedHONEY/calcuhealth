import { useEffect, useRef } from "react";

interface Particle {
  // Base 3D coordinates on the heart/neural manifold
  bx: number;
  by: number;
  bz: number;
  // Current displaced offsets
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  kind: "triangle" | "dot" | "shard";
  color: string;
  alpha: number;
  phase: number;
}

interface Landmark {
  bx: number;
  by: number;
  bz: number;
  label: string;
  metric: string;
  accent: string;
}

const PALETTE = [
  "#22d3ee", // cyan bioluminescence
  "#34d399", // clinical emerald
  "#38bdf8", // sky pulse
  "#a78bfa", // neural violet
  "#fbbf24", // warm gold shard
  "#f472b6", // arterial rose
];

function createHeartParticles(count: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    // Parametric 3D heart surface + interior volumetric scatter
    const shell = Math.pow(Math.random(), 0.35);
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    );
    // Volumetric thickness (fuller in upper lobes, tapering to apex)
    const thickness = (1 - Math.abs(hy) / 22) * 7.5 + 1.5;
    const hz = (Math.random() - 0.5) * 2 * thickness * (0.4 + 0.6 * shell);

    // Add outer floating ambient shards around the heart
    const isHalo = i > count * 0.84;
    const spread = isHalo ? 1.38 + Math.random() * 0.65 : shell;

    const kinds: Particle["kind"][] = ["triangle", "dot", "shard"];
    particles.push({
      bx: hx * spread + (isHalo ? (Math.random() - 0.5) * 8 : 0),
      by: hy * spread + (isHalo ? (Math.random() - 0.5) * 8 : 0),
      bz: hz * (isHalo ? 1.5 : 1),
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
      size: isHalo ? 2.2 + Math.random() * 3.8 : 1.6 + Math.random() * 2.8,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.025,
      kind: isHalo ? "triangle" : kinds[i % 3],
      color: PALETTE[i % PALETTE.length],
      alpha: isHalo ? 0.35 + Math.random() * 0.45 : 0.55 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return particles;
}

const LANDMARKS: Landmark[] = [
  { bx: -7.5, by: -6.5, bz: 4.5, label: "SA_NODE", metric: "72 BPM", accent: "#22d3ee" },
  { bx: 8.5, by: -3.2, bz: -3.0, label: "SPO2_PERF", metric: "99.1%", accent: "#34d399" },
  { bx: 0.5, by: 11.2, bz: 2.0, label: "APEX_SYNC", metric: "EF 64%", accent: "#f43f5e" },
  { bx: 13.5, by: 3.5, bz: 4.0, label: "AI_SCRIBE", metric: "READY", accent: "#a78bfa" },
];

export function BioTelemetryCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles = createHeartParticles(1250);
    let animId = 0;
    let width = 0;
    let height = 0;
    const mouse = { x: -9999, y: -9999, normX: 0, normY: 0, active: false };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.normX = (mouse.x / Math.max(width, 1) - 0.5) * 2;
      mouse.normY = (mouse.y / Math.max(height, 1) - 0.5) * 2;
      mouse.active = true;
    };

    const onPointerLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const startTime = performance.now();

    const render = (now: number) => {
      const t = (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Center cleanly on right half on desktop, centered on narrow screens
      const cx = width > 960 ? width * 0.68 : width * 0.5;
      const cy = height * 0.49;
      const scale = Math.min(width, height) * 0.027;

      // Subtle cardiac double-beat pulse (lub-dub)
      const beatCycle = (t * 1.15) % 1;
      const pulse =
        1 +
        0.045 * Math.exp(-Math.pow((beatCycle - 0.12) * 14, 2)) +
        0.03 * Math.exp(-Math.pow((beatCycle - 0.28) * 14, 2));

      // Smooth 3D rotation + cursor parallax
      const rotY = t * 0.24 + (mouse.active ? mouse.normX * 0.35 : 0);
      const rotX = Math.sin(t * 0.4) * 0.08 + (mouse.active ? -mouse.normY * 0.25 : 0);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Multi-hue shifting aurora glow behind the heart
      const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, scale * 25);
      glow.addColorStop(0, "rgba(168, 85, 247, 0.22)");
      glow.addColorStop(0.35, "rgba(34, 211, 238, 0.14)");
      glow.addColorStop(0.68, "rgba(244, 63, 94, 0.08)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Project particles
      const projected: {
        sx: number;
        sy: number;
        depth: number;
        p: Particle;
      }[] = [];

      for (const p of particles) {
        const px = p.bx * pulse;
        const py = p.by * pulse;
        const pz = p.bz * pulse;

        // Rotate Y then X
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;

        const fov = 42;
        const perspective = fov / (fov + z2 + 12);
        const targetX = cx + x1 * scale * perspective;
        const targetY = cy + y2 * scale * perspective;

        // Cursor repulsion field
        const mx = targetX + p.dx - mouse.x;
        const my = targetY + p.dy - mouse.y;
        const distSq = mx * mx + my * my;
        const radius = 105;
        if (mouse.active && distSq < radius * radius && distSq > 0.1) {
          const dist = Math.sqrt(distSq);
          const force = ((radius - dist) / radius) * 6.5;
          p.vx += (mx / dist) * force;
          p.vy += (my / dist) * force;
        }

        // Spring back to manifold
        p.vx += -p.dx * 0.08;
        p.vy += -p.dy * 0.08;
        p.vx *= 0.84;
        p.vy *= 0.84;
        p.dx += p.vx;
        p.dy += p.vy;
        p.rotation += p.spin;

        projected.push({
          sx: targetX + p.dx,
          sy: targetY + p.dy,
          depth: z2,
          p,
        });
      }

      projected.sort((a, b) => b.depth - a.depth);

      for (const item of projected) {
        const { sx, sy, depth, p } = item;
        const depthFade = Math.max(0.25, Math.min(1, (22 - depth) / 30));
        const twinkle = 0.78 + 0.22 * Math.sin(t * 2.5 + p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * depthFade * twinkle;
        ctx.translate(sx, sy);

        if (p.kind === "triangle") {
          ctx.rotate(p.rotation);
          const r = p.size * 1.15;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.86, r * 0.65);
          ctx.lineTo(-r * 0.86, r * 0.65);
          ctx.closePath();
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else if (p.kind === "shard") {
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.7, -p.size * 0.3, p.size * 1.4, p.size * 0.6);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Diagnostic Computer-Vision Landmarks + Dashed Trajectory Arcs (Pins 3 & 4)
      const landmarkPts = LANDMARKS.map((lm) => {
        const px = lm.bx * pulse;
        const py = lm.by * pulse;
        const pz = lm.bz * pulse;
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;
        const persp = 42 / (42 + z2 + 12);
        return {
          ...lm,
          sx: cx + x1 * scale * persp,
          sy: cy + y2 * scale * persp,
        };
      });

      // Dashed orbital connections
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -t * 18;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      ctx.lineWidth = 1;
      for (let i = 0; i < landmarkPts.length - 1; i++) {
        const a = landmarkPts[i];
        const b = landmarkPts[i + 1];
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.quadraticCurveTo(cx, cy - 30, b.sx, b.sy);
        ctx.stroke();
      }
      ctx.restore();

      // Bounding boxes & telemetry coordinate tags
      for (let i = 0; i < landmarkPts.length; i++) {
        const lm = landmarkPts[i];
        const boxW = 54 + (i % 2) * 18;
        const boxH = 42 + (i % 2) * 14;
        const bx = lm.sx - boxW / 2;
        const by = lm.sy - boxH / 2;

        ctx.save();
        ctx.strokeStyle = i === 2 ? "rgba(244, 63, 94, 0.72)" : "rgba(34, 211, 238, 0.52)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, boxW, boxH);

        // Glowing center node
        ctx.fillStyle = lm.accent;
        ctx.beginPath();
        ctx.arc(lm.sx, lm.sy, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Coordinate & metric HUD label
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = "rgba(244, 247, 251, 0.88)";
        const coordText = `x:${Math.round(lm.sx)} y:${Math.round(lm.sy)} // ${lm.metric}`;
        ctx.fillText(coordText, bx, by - 6);
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-crosshair touch-none"
      aria-label="Interactive 3D bioluminescent heart telemetry visualization"
    />
  );
}
