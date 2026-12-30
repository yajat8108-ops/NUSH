'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SectionHead from '../SectionHead';
import ConstellationDetail, { ConstellationInfo } from './ConstellationDetail';
import { useUniverseStore } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';

const CONSTELLATIONS: (ConstellationInfo & { x: number; y: number; stars: [number, number][] })[] = [
  {
    id: 'guitar',
    name: 'The Acoustic Guitar',
    symbol: '🎸',
    subtitle: 'The First Meet & Instant Gut Feeling',
    x: 22,
    y: 35,
    lore: 'On the very first day Yajat and Nush met in person, Yajat brought his acoustic guitar and sang for her. Right in that quiet moment, he knew in his gut that she was going to be his whole universe.',
    quote: 'The day I held my guitar and sang for you, I already knew my heart was in trouble.',
    stars: [[20, 25], [22, 35], [24, 45], [21, 55], [26, 38]],
  },
  {
    id: 'kiss_ab2',
    name: 'The Sacred AB-2 Kiss',
    symbol: '💋',
    subtitle: 'August 22, 2026 &middot; Quiet Walkway Colliding Hearts',
    x: 50,
    y: 28,
    lore: 'On the evening of August 22, 2026, just past AB-2 on their sacred walking route, the entire college world faded away and two hearts collided into an eternal memory.',
    quote: 'Two glowing hearts colliding into one eternal memory right past AB-2.',
    stars: [[45, 25], [50, 28], [55, 24], [58, 30], [52, 35], [50, 40]],
  },
  {
    id: 'teddy_yajat',
    name: 'Teddy Bear “Yajat”',
    symbol: '🧸',
    subtitle: 'The Fluffy Guardian & Emergency Cuddle Standby',
    x: 78,
    y: 32,
    lore: 'For her birthday, Yajat gave Anushka a fluffy teddy bear. She named the bear “Yajat” so she can hug him whenever she misses him. It remains the most adorable tribute in relationship history.',
    quote: 'Whenever you miss me, just hug that bear. Best tribute ever.',
    stars: [[74, 28], [82, 28], [78, 32], [73, 38], [83, 38], [78, 45]],
  },
  {
    id: 'maggi_2am',
    name: 'The 2 AM Cheese Maggi',
    symbol: '🍜',
    subtitle: 'Midnight Cravings Protocol & Extra Cheese',
    x: 32,
    y: 70,
    lore: 'Late-night hunger protocol: extra cheese, extra spicy, no questions asked, always on standby for Nush whenever she has midnight cravings.',
    quote: '2 AM Maggi loading... extra cheese, no questions asked 🍜❤️',
    stars: [[26, 66], [38, 66], [36, 75], [28, 75], [32, 60]],
  },
  {
    id: 'open_audi',
    name: 'Open Audi Under the Stars',
    symbol: '🏛️',
    subtitle: 'Pavitra Sacred Tears & The 8:00 PM Guards Sprint',
    x: 70,
    y: 68,
    lore: 'Open Audi is their sacred, pavitra spot under the cosmos where guards chase them out at 8:00 PM every single evening to start their long campus walk loop.',
    quote: '8:00 baje guards hume Open Audi se bhaga dete hain, but our hearts never leave this spot.',
    stars: [[64, 62], [70, 68], [76, 62], [73, 76], [67, 76]],
  },
];

export default function StargazingSky() {
  const { unlockAchievement } = useUniverseStore();
  const [selectedConstellation, setSelectedConstellation] = useState<ConstellationInfo | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerShowerRef = useRef<(() => void) | null>(null);

  // Background Starfield, Drifting Nebula, Crescent Moon & Rich Meteor Shower Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = canvas.offsetWidth || 800;
    let height = canvas.offsetHeight || 580;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.offsetWidth || 800;
      height = canvas.offsetHeight || 580;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const starColors = ['#ffffff', '#ffe8cc', '#d6e6ff', '#ffd6e7', '#fff5b8'];
    const stars = Array.from({ length: 220 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() < 0.12 ? Math.random() * 1.4 + 1.5 : Math.random() * 1.2 + 0.45,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: Math.random() * 0.03 + 0.008,
      driftX: (Math.random() - 0.5) * 0.04,
      color: starColors[i % starColors.length],
      flare: Math.random() < 0.09,
    }));

    // Floating cosmic dust motes
    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.08 - Math.random() * 0.14,
      r: Math.random() * 2 + 0.9,
      a: Math.random() * 0.35 + 0.1,
    }));

    interface Meteor {
      x: number;
      y: number;
      vx: number;
      vy: number;
      len: number;
      life: number;
      maxLife: number;
      width: number;
      hue: string;
      headColor: string;
    }

    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
    }

    const meteors: Meteor[] = [];
    const sparks: Spark[] = [];

    const spawnMeteor = (isFireball = false, fromTop = false) => {
      const palette = [
        { hue: 'rgba(255, 225, 150,', head: '#fff9e6' },
        { hue: 'rgba(255, 130, 185,', head: '#fff0f7' },
        { hue: 'rgba(150, 220, 255,', head: '#eefaff' },
        { hue: 'rgba(205, 175, 255,', head: '#f6f0ff' },
      ];
      const pick = palette[Math.floor(Math.random() * palette.length)];
      const angle = (26 + Math.random() * 14) * (Math.PI / 180);
      const speed = isFireball ? 9.5 + Math.random() * 3.5 : 6.2 + Math.random() * 4.2;
      meteors.push({
        x: fromTop ? Math.random() * width * 0.9 : Math.random() * width * 0.72 - 60,
        y: fromTop ? -20 : Math.random() * height * 0.38 - 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: isFireball ? 190 + Math.random() * 70 : 95 + Math.random() * 85,
        life: 0,
        maxLife: isFireball ? 110 : 65 + Math.random() * 40,
        width: isFireball ? 3.8 : 1.7 + Math.random() * 1.1,
        hue: pick.hue,
        headColor: pick.head,
      });
    };

    // Launch a celebratory shower immediately & expose to Wish button
    const launchShower = () => {
      for (let i = 0; i < 6; i++) {
        setTimeout(() => spawnMeteor(i === 0, true), i * 190);
      }
    };
    triggerShowerRef.current = launchShower;
    spawnMeteor(true, true);
    setTimeout(() => spawnMeteor(false, false), 900);

    let nextMeteorAt = performance.now() + 1800;
    let t = 0;

    const render = () => {
      t += 0.01;
      ctx.clearRect(0, 0, width, height);

      // Slowly drifting layered nebula clouds
      const neb1 = ctx.createRadialGradient(
        width * (0.48 + Math.sin(t * 0.35) * 0.08),
        height * (0.42 + Math.cos(t * 0.25) * 0.06),
        40,
        width * 0.5,
        height * 0.45,
        width * 0.72
      );
      neb1.addColorStop(0, 'rgba(185, 174, 245, 0.16)');
      neb1.addColorStop(0.38, 'rgba(255, 92, 142, 0.10)');
      neb1.addColorStop(0.75, 'rgba(88, 42, 185, 0.06)');
      neb1.addColorStop(1, 'transparent');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, width, height);

      const neb2 = ctx.createRadialGradient(
        width * (0.24 + Math.cos(t * 0.28) * 0.06),
        height * (0.68 + Math.sin(t * 0.3) * 0.05),
        20,
        width * 0.24,
        height * 0.68,
        width * 0.45
      );
      neb2.addColorStop(0, 'rgba(72, 185, 255, 0.10)');
      neb2.addColorStop(0.6, 'rgba(130, 80, 220, 0.04)');
      neb2.addColorStop(1, 'transparent');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, width, height);

      // Soft crescent moon with ambient halo
      const mx = width * 0.87;
      const my = height * 0.18;
      const moonHalo = ctx.createRadialGradient(mx, my, 12, mx, my, 92);
      moonHalo.addColorStop(0, 'rgba(255, 240, 200, 0.32)');
      moonHalo.addColorStop(0.45, 'rgba(255, 210, 175, 0.08)');
      moonHalo.addColorStop(1, 'transparent');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(mx, my, 92, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff3d1';
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090512';
      ctx.beginPath();
      ctx.arc(mx + 10, my - 6, 21, 0, Math.PI * 2);
      ctx.fill();

      // Background twinkling starfield with cross-flares
      stars.forEach((s) => {
        s.phase += s.twinkleSpeed;
        s.x += s.driftX;
        if (s.x < 0) s.x = width;
        if (s.x > width) s.x = 0;
        const alpha = 0.25 + 0.75 * (Math.sin(s.phase) * 0.5 + 0.5);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        if (s.flare && alpha > 0.7) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(s.x - s.radius * 3.2, s.y);
          ctx.lineTo(s.x + s.radius * 3.2, s.y);
          ctx.moveTo(s.x, s.y - s.radius * 3.2);
          ctx.lineTo(s.x, s.y + s.radius * 3.2);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;

      // Floating stardust motes
      motes.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) { m.y = height + 10; m.x = Math.random() * width; }
        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;
        ctx.fillStyle = `rgba(255, 220, 235, ${m.a})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Glowing constellation lines & star nodes
      CONSTELLATIONS.forEach((c) => {
        ctx.strokeStyle = 'rgba(255, 158, 201, 0.36)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        c.stars.forEach(([sx, sy], idx) => {
          const px = (sx / 100) * width;
          const py = (sy / 100) * height;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        c.stars.forEach(([sx, sy]) => {
          const px = (sx / 100) * width;
          const py = (sy / 100) * height;
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 221, 140, 0.92)';
          ctx.shadowColor = '#FF5C8E';
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      });

      // Regular ambient meteor spawning
      const now = performance.now();
      if (now >= nextMeteorAt) {
        spawnMeteor(Math.random() < 0.22, Math.random() < 0.4);
        nextMeteorAt = now + 1100 + Math.random() * 1900;
      }

      // Update & draw meteors with tapered glowing gradient tails
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life += 1;
        const fade = m.life < 12 ? m.life / 12 : Math.max(0, 1 - (m.life - 12) / (m.maxLife - 12));
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / mag) * m.len;
        const ty = m.y - (m.vy / mag) * m.len;

        const tail = ctx.createLinearGradient(tx, ty, m.x, m.y);
        tail.addColorStop(0, `${m.hue}0)`);
        tail.addColorStop(0.7, `${m.hue}${(fade * 0.45).toFixed(3)})`);
        tail.addColorStop(1, `${m.hue}${fade.toFixed(3)})`);
        ctx.strokeStyle = tail;
        ctx.lineWidth = m.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();

        // Bright glowing meteor head
        const headGlow = ctx.createRadialGradient(m.x, m.y, 0.5, m.x, m.y, m.width * 5);
        headGlow.addColorStop(0, `rgba(255,255,255,${fade})`);
        headGlow.addColorStop(0.4, `${m.hue}${(fade * 0.7).toFixed(3)})`);
        headGlow.addColorStop(1, `${m.hue}0)`);
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 5, 0, Math.PI * 2);
        ctx.fill();

        // Shed trailing sparks
        if (Math.random() < 0.6) {
          sparks.push({
            x: m.x,
            y: m.y,
            vx: -m.vx * 0.12 + (Math.random() - 0.5) * 1.1,
            vy: -m.vy * 0.12 + (Math.random() - 0.5) * 1.1,
            life: 0,
            maxLife: 18 + Math.random() * 14,
            color: m.headColor,
          });
        }

        if (m.life >= m.maxLife || m.x > width + 220 || m.y > height + 220) {
          meteors.splice(i, 1);
        }
      }

      // Meteor spark particles
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life += 1;
        const a = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 1.5 * a + 0.4, 0, Math.PI * 2);
        ctx.fill();
        if (sp.life >= sp.maxLife) sparks.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    render();

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      triggerShowerRef.current = null;
    };
  }, []);

  const handleSelect = (c: ConstellationInfo) => {
    SoundEngine.chime();
    unlockAchievement('stargazer_cosmic');
    setSelectedConstellation(c);
  };

  const handleWishOnStar = () => {
    SoundEngine.confettiPop();
    triggerShowerRef.current?.();
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { x: 0.5, y: 0.4 },
      colors: ['#FFDD8C', '#FF5C8E', '#B9AEF5', '#ffffff'],
    });
  };

  return (
    <section id="stargazing-sky" className="anniversary-section py-16 px-4 max-w-5xl mx-auto font-nunito select-none">
      <SectionHead
        eyebrow="our #1 undisputed dream date"
        title="Late-Night Stargazing Observatory 🌌"
        subtitle="just the two of us under the infinite cosmos, connecting our sacred milestones into constellations"
      />

      {/* Prominent Constellation Quick-Navigation Strip */}
      <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap mt-6 mb-4">
        {CONSTELLATIONS.map((c) => (
          <button
            key={c.id}
            onClick={() => handleSelect(c)}
            className="px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-mono text-xs font-bold transition-all shadow hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <span>{c.symbol}</span>
            <span>{c.name}</span>
          </button>
        ))}
      </div>

      {/* Immersive Stargazing Canvas Container */}
      <div className="relative w-full h-[580px] rounded-[36px] overflow-hidden bg-gradient-to-b from-[#06040b] via-[#0d0718] to-[#140a25] border-4 border-pink-500/40 shadow-[0_0_90px_rgba(236,72,153,0.3)]">
        {/* Real-time star animation canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* Ambient Top Indicator & Wish Trigger */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono text-zinc-300 z-10">
          <span className="flex items-center gap-1.5 bg-black/60 px-3.5 py-1.5 rounded-full border border-white/15 backdrop-blur-md shadow">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400 animate-pulse" />
            <span>VIT Bhopal Night Sky &middot; Live Coordinates</span>
          </span>

          <button
            onClick={handleWishOnStar}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-pink-600 hover:from-amber-400 hover:to-pink-500 text-white px-3.5 py-1.5 rounded-full font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer text-xs"
          >
            <span>✨</span>
            <span>Make a Wish on a Star</span>
          </button>
        </div>

        {/* Constellations Grid Placement with Radiant Glow */}
        {CONSTELLATIONS.map((c) => (
          <motion.div
            key={c.id}
            style={{ left: `${c.x}%`, top: `${c.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.95 }}
          >
            <button
              onClick={() => handleSelect(c)}
              className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
            >
              {/* Glowing Pulse Ring around constellation */}
              <div className="relative flex items-center justify-center">
                <span className="absolute w-14 h-14 rounded-full bg-pink-500/30 group-hover:bg-pink-500/50 animate-ping" />
                <div className="w-12 h-12 rounded-full bg-black/70 border-2 border-pink-400 group-hover:border-pink-200 flex items-center justify-center text-2xl shadow-[0_0_20px_rgba(255,92,142,0.8)] backdrop-blur-md transition-all">
                  {c.symbol}
                </div>
              </div>

              {/* Label */}
              <span className="text-[11px] font-mono font-bold text-pink-200 group-hover:text-white bg-black/80 px-3 py-1 rounded-full border border-white/20 whitespace-nowrap shadow-lg transition-colors">
                {c.name}
              </span>
            </button>
          </motion.div>
        ))}

        {/* Bottom Romantic Quote Ribbon */}
        <div className="absolute bottom-5 left-4 right-4 text-center z-10 pointer-events-none">
          <p className="font-caveat text-2xl sm:text-3xl text-pink-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
            &ldquo;Even across infinite galaxies, every single star spells your name, Nushi ✨&rdquo;
          </p>
        </div>
      </div>

      {/* Constellation Memory Card Modal */}
      <ConstellationDetail
        constellation={selectedConstellation}
        onClose={() => setSelectedConstellation(null)}
      />
    </section>
  );
}
