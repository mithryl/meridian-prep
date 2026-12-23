"use client";

import { useEffect, useRef } from "react";

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  speed: number;
  twinkleSpeed: number;
  twinklePhase: number;
}

interface Ripple {
  x: number;
  y: number;
  born: number;
  maxRadius: number;
  duration: number;
}

function makeStars(count: number, seed: number): Star[] {
  const r = seededRandom(seed);
  return Array.from({ length: count }, () => {
    const z = r();
    return {
      x: r(),
      y: r(),
      z,
      size: 0.4 + z * 2.2,
      alpha: 0.15 + z * 0.55,
      speed: 3 + z * 12,
      twinkleSpeed: 0.5 + r() * 1.5,
      twinklePhase: r() * Math.PI * 2,
    };
  });
}

export default function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>(makeStars(120, 42));
  const ripplesRef = useRef<Ripple[]>([]);
  const frameRef = useRef(0);
  const lastRippleRef = useRef(0);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      cvs.width = window.innerWidth;
      cvs.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const t0 = performance.now();

    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      const w = cvs.width;
      const h = cvs.height;

      ctx.clearRect(0, 0, w, h);

      // ---- spawn ripples ----
      if (t - lastRippleRef.current > 0.4 + Math.random() * 0.8) {
        lastRippleRef.current = t;
        ripplesRef.current.push({
          x: Math.random() * w,
          y: Math.random() * h,
          born: t,
          maxRadius: 30 + Math.random() * 50,
          duration: 2.5 + Math.random() * 1.5,
        });
      }

      // ---- draw ripples (3D) ----
      ripplesRef.current = ripplesRef.current.filter((rip) => {
        const age = t - rip.born;
        if (age > rip.duration) return false;

        const progress = age / rip.duration;
        const fade = 1 - progress;
        const radius = rip.maxRadius * progress;

        const drawRing = (rad: number, opacity: number, thickness: number) => {
          if (rad < 1) return;

          // Shadow arc (bottom half, offset down) — depth cue
          ctx.beginPath();
          ctx.arc(rip.x, rip.y + 2, rad, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.strokeStyle = `rgba(0,0,0,${(opacity * 0.3).toFixed(3)})`;
          ctx.lineWidth = thickness + 1;
          ctx.stroke();

          // Bottom half of ring — darker, in shadow
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rad, 0.05 * Math.PI, 0.95 * Math.PI);
          ctx.strokeStyle = `rgba(120,160,200,${(opacity * 0.5).toFixed(3)})`;
          ctx.lineWidth = thickness;
          ctx.stroke();

          // Top half of ring — bright highlight catching light
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rad, 1.05 * Math.PI, 1.95 * Math.PI);
          ctx.strokeStyle = `rgba(220,240,255,${(opacity * 0.9).toFixed(3)})`;
          ctx.lineWidth = thickness;
          ctx.stroke();

          // Specular highlight on top-left of ring
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rad, 1.3 * Math.PI, 1.6 * Math.PI);
          ctx.strokeStyle = `rgba(255,255,255,${(opacity * 0.5).toFixed(3)})`;
          ctx.lineWidth = thickness * 0.6;
          ctx.stroke();
        };

        // Outer ring
        drawRing(radius, fade * 0.18, 2);

        // Second ring (delayed)
        if (progress > 0.15) {
          const p2 = (progress - 0.15) / 0.85;
          drawRing(rip.maxRadius * p2 * 0.7, (1 - p2) * 0.14, 1.5);
        }

        // Third ring (more delayed)
        if (progress > 0.3) {
          const p3 = (progress - 0.3) / 0.7;
          drawRing(rip.maxRadius * p3 * 0.45, (1 - p3) * 0.1, 1);
        }

        // Center refraction lens — simulates water distortion
        if (progress < 0.4) {
          const lensFade = 1 - progress / 0.4;
          const lensR = 6 + progress * 10;

          // Radial refraction gradient
          const lens = ctx.createRadialGradient(
            rip.x - 1, rip.y - 1, 0,
            rip.x, rip.y, lensR
          );
          lens.addColorStop(0, `rgba(255,255,255,${(lensFade * 0.2).toFixed(3)})`);
          lens.addColorStop(0.4, `rgba(200,225,255,${(lensFade * 0.1).toFixed(3)})`);
          lens.addColorStop(0.7, `rgba(150,190,230,${(lensFade * 0.05).toFixed(3)})`);
          lens.addColorStop(1, "rgba(150,190,230,0)");
          ctx.fillStyle = lens;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, lensR, 0, Math.PI * 2);
          ctx.fill();

          // Specular dot — bright reflection
          if (progress < 0.2) {
            const specFade = 1 - progress / 0.2;
            ctx.beginPath();
            ctx.arc(rip.x - 2, rip.y - 2, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,255,255,${(specFade * 0.45).toFixed(3)})`;
            ctx.fill();
          }
        }

        return true;
      });

      // ---- draw stars ----
      for (const s of starsRef.current) {
        const sx = (((s.x - (t * s.speed) / w) % 1) + 1) % 1 * w;
        const sy = (s.y + Math.sin(t * 0.15 + s.twinklePhase) * 0.008) * h;

        const twinkle = 0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        const a = s.alpha * (0.4 + twinkle * 0.6);

        if (s.z > 0.6) {
          const glowR = s.size * 3;
          const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
          glow.addColorStop(0, `rgba(200,220,255,${(a * 0.3).toFixed(3)})`);
          glow.addColorStop(1, "rgba(200,220,255,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(sx - glowR, sy - glowR, glowR * 2, glowR * 2);
        }

        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220,230,250,${a.toFixed(3)})`;
        ctx.fill();

        if (s.z > 0.4) {
          const trailLen = s.z * 6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + trailLen, sy);
          ctx.strokeStyle = `rgba(220,230,250,${(a * 0.25).toFixed(3)})`;
          ctx.lineWidth = s.size * 0.6;
          ctx.stroke();
        }
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      {/* Background image */}
      <div
        className="fixed inset-0"
        style={{
          backgroundImage: "radial-gradient(ellipse at 28% 30%, #146073, #101e36 54%, #050c15)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
      {/* Dark gradient overlay */}
      <div
        className="fixed inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(5,10,20,0.7) 0%, rgba(8,15,28,0.55) 30%, rgba(5,10,20,0.5) 60%, rgba(3,8,18,0.75) 100%)",
        }}
      />
      {/* Animated starfield + ripples */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full"
        style={{ zIndex: 1 }}
      />
    </>
  );
}
