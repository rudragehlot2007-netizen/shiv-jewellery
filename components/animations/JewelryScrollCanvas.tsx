'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Play, Pause, Sparkles } from 'lucide-react';
import Link from 'next/link';

gsap.registerPlugin(ScrollTrigger);

interface JewelryScrollCanvasProps {
  sequence: 'floral' | 'bridal';
  eyebrow: string;
  title: string;
  description: string;
  ctaHref: string;
  ctaLabel: string;
  totalFrames?: number;
  reversed?: boolean;
}

function padFrame(n: number) {
  return String(n).padStart(3, '0');
}

export function JewelryScrollCanvas({
  sequence,
  eyebrow,
  title,
  description,
  ctaHref,
  ctaLabel,
  totalFrames = 240,
  reversed = false,
}: JewelryScrollCanvasProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const frameObj = useRef({ frame: 0 });
  const frameLabelRef = useRef<HTMLSpanElement>(null);
  const hudPctRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(0);

  const [loadedPct, setLoadedPct] = useState(0);
  const [fallbackError, setFallbackError] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const updateHud = useCallback(
    (frameFloat: number) => {
      const clamped = Math.max(1, Math.min(totalFrames, Math.round(frameFloat) + 1));
      const pct = Math.round((clamped / totalFrames) * 100);
      if (frameLabelRef.current) {
        frameLabelRef.current.textContent = `Scroll-Sync Frame ${clamped} / ${totalFrames}`;
      }
      if (hudPctRef.current) {
        hudPctRef.current.textContent = `${pct}%`;
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${pct}%`;
      }
    },
    [totalFrames]
  );

  const drawFrame = useCallback(
    (index: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const clamped = Math.max(0, Math.min(totalFrames - 1, Math.round(index)));
      let img = imagesRef.current[clamped];

      // Find nearest loaded frame if exact frame is still streaming in
      if (!img || !img.complete || img.naturalWidth === 0) {
        for (let offset = 1; offset < 25; offset++) {
          const back = imagesRef.current[clamped - offset];
          if (back && back.complete && back.naturalWidth > 0) {
            img = back;
            break;
          }
          const fwd = imagesRef.current[clamped + offset];
          if (fwd && fwd.complete && fwd.naturalWidth > 0) {
            img = fwd;
            break;
          }
        }
      }

      if (!img || !img.complete || img.naturalWidth === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#070606';
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Preserve original proportions (contain inside canvas)
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = rect.width / rect.height;
      let drawW = rect.width;
      let drawH = rect.height;
      let offsetX = 0;
      let offsetY = 0;

      if (imgRatio > canvasRatio) {
        drawH = rect.width / imgRatio;
        offsetY = (rect.height - drawH) / 2;
      } else {
        drawW = rect.height * imgRatio;
        offsetX = (rect.width - drawW) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    },
    [totalFrames]
  );

  useEffect(() => {
    let cancelled = false;
    imagesRef.current = new Array(totalFrames).fill(null);

    const loadFrame = (idx: number) => {
      if (cancelled || idx < 0 || idx >= totalFrames || imagesRef.current[idx]) return;
      const img = new Image();
      img.src = `/animations/${sequence}/${padFrame(idx + 1)}.webp`;
      img.onload = () => {
        if (cancelled) return;
        loadedRef.current += 1;
        if (loadedRef.current === totalFrames || loadedRef.current % 12 === 0) {
          setLoadedPct(Math.round((loadedRef.current / totalFrames) * 100));
        }
        if (idx === 0 || idx === Math.round(frameObj.current.frame)) {
          drawFrame(frameObj.current.frame);
        }
      };
      img.onerror = () => {
        if (idx === 0 && !cancelled) setFallbackError(true);
      };
      imagesRef.current[idx] = img;
    };

    // Priority load keyframes (every 8th frame) first for instant scrubbing
    for (let i = 0; i < totalFrames; i += 8) {
      loadFrame(i);
    }

    // Stream remaining frames in gentle batches
    let next = 0;
    const batchTimer = setInterval(() => {
      if (cancelled) return;
      let loadedInBatch = 0;
      while (next < totalFrames && loadedInBatch < 10) {
        if (!imagesRef.current[next]) {
          loadFrame(next);
          loadedInBatch++;
        }
        next++;
      }
      if (next >= totalFrames) clearInterval(batchTimer);
    }, 45);

    return () => {
      cancelled = true;
      clearInterval(batchTimer);
    };
  }, [sequence, totalFrames, drawFrame]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const isDesktop = window.innerWidth >= 1024;
      gsap.to(frameObj.current, {
        frame: totalFrames - 1,
        snap: 'frame',
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top 76px',
          end: isDesktop ? '+=1800' : '+=900',
          scrub: 0.45,
          pin: isDesktop,
          anticipatePin: 1,
          onUpdate: () => {
            updateHud(frameObj.current.frame);
            drawFrame(frameObj.current.frame);
          },
        },
      });
    }, section);

    const handleResize = () => drawFrame(frameObj.current.frame);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ctx.revert();
    };
  }, [totalFrames, drawFrame, updateHud]);

  // Optional auto-play toggle for interactive inspection
  useEffect(() => {
    if (!isAutoPlaying) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      if (now - last > 33) {
        frameObj.current.frame = (frameObj.current.frame + 1) % totalFrames;
        updateHud(frameObj.current.frame);
        drawFrame(frameObj.current.frame);
        last = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoPlaying, totalFrames, drawFrame, updateHud]);

  return (
    <section ref={sectionRef} className="scroll-showcase">
      <div className="container scroll-showcase-inner">
        <div
          style={{
            order: reversed ? 2 : 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}
        >
          <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={13} /> {eyebrow}
          </span>
          <h2 className="section-title">{title}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', maxWidth: 500 }}>
            {description}
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
              marginTop: '0.5rem',
            }}
          >
            <Link href={ctaHref} className="btn btn-gold">
              {ctaLabel}
            </Link>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setIsAutoPlaying((p) => !p)}
            >
              {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isAutoPlaying ? 'Pause Deconstruction' : 'Auto-Play Atelier View'}
            </button>
          </div>

          <div style={{ marginTop: '0.75rem', maxWidth: 420 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.72rem',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: '0.45rem',
              }}
            >
              <span ref={frameLabelRef}>Scroll-Sync Frame 1 / {totalFrames}</span>
              <span>{loadedPct < 100 ? `Streaming ${loadedPct}%` : 'Ready'}</span>
            </div>
            <div style={{ height: 2, background: 'rgba(212, 175, 55, 0.16)', borderRadius: 2, overflow: 'hidden' }}>
              <div
                ref={progressBarRef}
                style={{
                  height: '100%',
                  width: '0%',
                  background: 'linear-gradient(90deg, var(--gold), var(--champagne))',
                  transition: 'width 0.1s linear',
                }}
              />
            </div>
          </div>
        </div>

        <div className="canvas-stage" style={{ order: reversed ? 1 : 2 }}>
          {fallbackError ? (
            <img
              src={`/animations/${sequence}/001.webp`}
              alt={title}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <canvas ref={canvasRef} aria-label={`${title} 3D deconstruction animation`} />
          )}
          <div className="canvas-hud">
            <span>SHIV ATELIER • 240-FRAME STUDY</span>
            <span ref={hudPctRef}>0%</span>
          </div>
        </div>
      </div>
    </section>
  );
}
