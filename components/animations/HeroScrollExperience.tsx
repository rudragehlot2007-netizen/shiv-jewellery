'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Pause, Play, Sparkles } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_FRAMES = 240;

function padFrame(n: number) {
  return String(n).padStart(3, '0');
}

export function HeroScrollExperience() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const beat3Ref = useRef<HTMLDivElement>(null);

  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const frameObj = useRef({ frame: 0 });
  const hudFrameRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(0);

  const [loadedPct, setLoadedPct] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);

  const updateHud = useCallback((frameFloat: number) => {
    const clampedFrame = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(frameFloat) + 1));
    const pct = Math.round((clampedFrame / TOTAL_FRAMES) * 100);
    if (hudFrameRef.current) {
      hudFrameRef.current.textContent = `${padFrame(clampedFrame)} / ${TOTAL_FRAMES} (${pct}%)`;
    }
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${pct}%`;
    }
  }, []);

  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(index)));
    let img = imagesRef.current[clamped];

    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let offset = 1; offset < 30; offset++) {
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

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#070606';
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Full-bleed cover scaling while preserving original proportions
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = rect.width / rect.height;
    let drawW = rect.width;
    let drawH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > canvasRatio) {
      drawH = rect.height;
      drawW = rect.height * imgRatio;
      offsetX = (rect.width - drawW) / 2;
    } else {
      drawW = rect.width;
      drawH = rect.width / imgRatio;
      offsetY = (rect.height - drawH) / 2;
    }

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }, []);

  // Progressive frame loader (Frame 1 first, then keyframes, then all 240)
  useEffect(() => {
    let cancelled = false;
    imagesRef.current = new Array(TOTAL_FRAMES).fill(null);

    const loadFrame = (idx: number) => {
      if (cancelled || idx < 0 || idx >= TOTAL_FRAMES || imagesRef.current[idx]) return;
      const img = new Image();
      img.src = `/animations/bridal/${padFrame(idx + 1)}.webp`;
      img.onload = () => {
        if (cancelled) return;
        loadedRef.current += 1;
        if (loadedRef.current === TOTAL_FRAMES || loadedRef.current % 12 === 0) {
          setLoadedPct(Math.round((loadedRef.current / TOTAL_FRAMES) * 100));
        }
        if (idx === 0 || Math.abs(idx - Math.round(frameObj.current.frame)) <= 1) {
          drawFrame(frameObj.current.frame);
        }
      };
      img.onerror = () => {
        if (idx === 0 && !cancelled) setFallbackError(true);
      };
      imagesRef.current[idx] = img;
    };

    loadFrame(0);
    for (let i = 0; i < TOTAL_FRAMES; i += 6) {
      loadFrame(i);
    }

    let next = 0;
    const batchTimer = setInterval(() => {
      if (cancelled) return;
      let count = 0;
      while (next < TOTAL_FRAMES && count < 12) {
        if (!imagesRef.current[next]) {
          loadFrame(next);
          count++;
        }
        next++;
      }
      if (next >= TOTAL_FRAMES) clearInterval(batchTimer);
    }, 35);

    return () => {
      cancelled = true;
      clearInterval(batchTimer);
    };
  }, [drawFrame]);

  // GSAP ScrollTrigger pinning + 3-act parallax choreography + mouse depth
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const cleanupMouse: Array<() => void> = [];

    const ctx = gsap.context(() => {
      const isDesktop = window.innerWidth >= 1024;
      const scrollDistance = isDesktop ? 2600 : 1400;

      // Initial entrance for Act I
      if (beat1Ref.current) {
        gsap.from(beat1Ref.current.children, {
          y: 34,
          opacity: 0,
          duration: 1.0,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      // Master pinned timeline scrubbing all 240 frames + editorial story beats
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: 'top 76px',
          end: `+=${scrollDistance}`,
          scrub: 0.45,
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            const targetFrame = self.progress * (TOTAL_FRAMES - 1);
            frameObj.current.frame = targetFrame;
            updateHud(targetFrame);
            drawFrame(targetFrame);
          },
        },
      });

      // Beat 1 exits smoothly (0.0 -> 0.28)
      if (beat1Ref.current) {
        tl.to(
          beat1Ref.current,
          { autoAlpha: 0, y: -60, pointerEvents: 'none', duration: 0.24, ease: 'power2.in' },
          0.12
        );
      }

      // Beat 2 enters during deconstruction (0.28 -> 0.64)
      if (beat2Ref.current) {
        tl.fromTo(
          beat2Ref.current,
          { autoAlpha: 0, y: 60, pointerEvents: 'none' },
          { autoAlpha: 1, y: 0, pointerEvents: 'auto', duration: 0.14, ease: 'power2.out' },
          0.3
        ).to(
          beat2Ref.current,
          { autoAlpha: 0, y: -55, pointerEvents: 'none', duration: 0.14, ease: 'power2.in' },
          0.56
        );
      }

      // Beat 3 enters as the necklace reassembles (0.68 -> 1.0)
      if (beat3Ref.current) {
        tl.fromTo(
          beat3Ref.current,
          { autoAlpha: 0, y: 60, pointerEvents: 'none' },
          { autoAlpha: 1, y: 0, pointerEvents: 'auto', duration: 0.16, ease: 'power2.out' },
          0.7
        );
      }

      // Subtle canvas scale parallax through the scroll
      if (canvasWrapRef.current) {
        tl.fromTo(
          canvasWrapRef.current,
          { scale: 1.06 },
          { scale: 1.0, duration: 1, ease: 'none' },
          0
        );
      }

      // Mouse-reactive parallax on desktop pointers
      if (window.matchMedia('(pointer: fine)').matches && overlayRef.current && canvasWrapRef.current) {
        const xOverlay = gsap.quickTo(overlayRef.current, 'x', { duration: 0.85, ease: 'power3.out' });
        const yOverlay = gsap.quickTo(overlayRef.current, 'y', { duration: 0.85, ease: 'power3.out' });
        const xCanvas = gsap.quickTo(canvasWrapRef.current, 'x', { duration: 1.1, ease: 'power3.out' });
        const yCanvas = gsap.quickTo(canvasWrapRef.current, 'y', { duration: 1.1, ease: 'power3.out' });

        const onMove = (e: MouseEvent) => {
          const rect = hero.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          xOverlay(nx * 18);
          yOverlay(ny * 14);
          xCanvas(nx * -16);
          yCanvas(ny * -12);
        };

        const onLeave = () => {
          xOverlay(0);
          yOverlay(0);
          xCanvas(0);
          yCanvas(0);
        };

        hero.addEventListener('mousemove', onMove);
        hero.addEventListener('mouseleave', onLeave);
        cleanupMouse.push(() => {
          hero.removeEventListener('mousemove', onMove);
          hero.removeEventListener('mouseleave', onLeave);
        });
      }
    }, hero);

    const handleResize = () => drawFrame(frameObj.current.frame);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cleanupMouse.forEach((fn) => fn());
      ctx.revert();
    };
  }, [drawFrame, updateHud]);

  // Optional auto-play preview button
  useEffect(() => {
    if (!isAutoPlaying) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      if (now - last > 30) {
        frameObj.current.frame = (frameObj.current.frame + 1) % TOTAL_FRAMES;
        updateHud(frameObj.current.frame);
        drawFrame(frameObj.current.frame);
        last = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoPlaying, drawFrame, updateHud]);

  return (
    <section ref={heroRef} className="hero-fullscreen" aria-label="SHIV JEWELRY Cinematic Hero">
      {/* Full-Bleed 240-Frame Canvas Stage */}
      <div ref={canvasWrapRef} className="hero-canvas-backdrop">
        {fallbackError ? (
          <img
            src="/images/gallery-3.jpg"
            alt="SHIV JEWELRY Rajwada Polki & Diamond Bridal Haar"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <canvas ref={canvasRef} aria-label="SHIV JEWELRY Bridal Necklace 240-frame deconstruction" />
        )}
      </div>

      {/* Cinematic Vignette for Luxury Contrast */}
      <div className="hero-vignette" aria-hidden="true" />

      {/* Editorial Story Beats with Parallax Overlay */}
      <div ref={overlayRef} className="container hero-overlay-stage">
        {/* Act I: Entrance (0% - 28%) */}
        <div ref={beat1Ref} className="hero-beat hero-beat-active">
          <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <Sparkles size={13} /> SHIV JEWELRY • HIGH JEWELRY ATELIER
          </span>
          <h1 className="hero-headline">
            Sculpted in <em>22K Gold</em>,<br />Eternal in Light.
          </h1>
          <p className="hero-lead">
            Scroll to experience our flagship Rajwada Bridal Haar deconstruct in mid-air—crafted with BIS 916 gold, uncut polki, and VVS-EF diamonds.
          </p>
          <div className="hero-cta-row">
            <Link href="/products" className="btn btn-gold">
              Explore Fine Jewelry <ArrowRight size={15} />
            </Link>
            <Link href="/products?tag=Bridal" className="btn btn-outline">
              Bridal Trousseau
            </Link>
          </div>
        </div>

        {/* Act II: Deconstruction (30% - 62%) */}
        <div ref={beat2Ref} className="hero-beat hero-beat-hidden">
          <span className="eyebrow">Act II • Anatomy of Royalty</span>
          <h2 className="hero-headline" style={{ fontSize: 'clamp(2.3rem, 4.8vw, 4.2rem)' }}>
            420 Hours of <em>Karigar</em> Precision.
          </h2>
          <p className="hero-lead">
            Every articulated link, hand-engraved filigree scroll, and rose-cut polki seat is engineered to drape weightlessly across the collarbone.
          </p>
        </div>

        {/* Act III: Reassembly (68% - 100%) */}
        <div ref={beat3Ref} className="hero-beat hero-beat-hidden">
          <span className="eyebrow">Act III • Heirloom Permanence</span>
          <h2 className="hero-headline" style={{ fontSize: 'clamp(2.3rem, 4.8vw, 4.2rem)' }}>
            The <em>Rajwada</em> Bridal Haar.
          </h2>
          <p className="hero-lead">
            BIS 916 Hallmarked • IGI &amp; GIA Certified • 100% Insured Armored Delivery Across India.
          </p>
          <div className="hero-cta-row">
            <Link href="/products/rajwada-polki-diamond-bridal-haar" className="btn btn-gold">
              Acquire This Piece <ArrowRight size={15} />
            </Link>
            <Link href="/collections" className="btn btn-outline">
              View All Suites
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Luxury Atelier HUD */}
      <div className="hero-bottom-hud">
        <div className="container hero-hud-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setIsAutoPlaying((p) => !p)}
              className="btn btn-outline btn-sm"
              style={{ backdropFilter: 'blur(8px)' }}
            >
              {isAutoPlaying ? <Pause size={13} /> : <Play size={13} />}
              {isAutoPlaying ? 'Pause' : 'Auto-Play'}
            </button>
            <span style={{ fontSize: '0.7rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--champagne)' }}>
              SHIV ATELIER • <span ref={hudFrameRef}>001 / {TOTAL_FRAMES} (0%)</span>
              {loadedPct < 100 ? ` • Loading ${loadedPct}%` : ''}
            </span>
          </div>

          <a
            href="#collections-start"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.7rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'var(--champagne)',
            }}
          >
            Scroll to Explore <ArrowDown size={13} />
          </a>
        </div>

        <div style={{ height: 2, width: '100%', background: 'rgba(212, 175, 55, 0.14)' }}>
          <div
            ref={progressBarRef}
            style={{
              height: '100%',
              width: '0%',
              background: 'linear-gradient(90deg, var(--gold), var(--champagne))',
              transition: 'width 0.08s linear',
            }}
          />
        </div>
      </div>
    </section>
  );
}
