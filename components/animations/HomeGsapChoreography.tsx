'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function HomeGsapChoreography({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const cleanupMouse: Array<() => void> = [];

    const ctx = gsap.context(() => {
      // Hero entrance stagger
      gsap.from('[data-hero-reveal]', {
        y: 42,
        opacity: 0,
        duration: 1.1,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'opacity',
      });

      // Ambient slow float for hero cameos & rings
      gsap.utils.toArray<HTMLElement>('[data-float]').forEach((el, idx) => {
        gsap.to(el, {
          y: idx % 2 === 0 ? -12 : 12,
          rotation: idx % 2 === 0 ? 1.5 : -1.5,
          duration: 3.6 + idx * 0.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      // Multi-layer scroll parallax across the entire Hero section
      const heroSection = root.querySelector<HTMLElement>('[data-hero-section]');
      if (heroSection) {
        heroSection.querySelectorAll<HTMLElement>('[data-hero-layer]').forEach((layer) => {
          const speed = Number(layer.dataset.heroLayer || 0);
          gsap.fromTo(
            layer,
            { yPercent: 0 },
            {
              yPercent: speed * 100,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });

        // Inner hero image depth zoom on scroll
        const heroMainImg = heroSection.querySelector<HTMLElement>('[data-hero-img]');
        if (heroMainImg) {
          gsap.fromTo(
            heroMainImg,
            { scale: 1.12, yPercent: -5 },
            {
              scale: 1,
              yPercent: 7,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }

        // Mouse-reactive 3D depth parallax for fine pointers
        if (window.matchMedia('(pointer: fine)').matches) {
          const depthEls = Array.from(heroSection.querySelectorAll<HTMLElement>('[data-mouse-depth]')).map(
            (el) => ({
              depth: Number(el.dataset.mouseDepth || 20),
              xTo: gsap.quickTo(el, 'x', { duration: 0.85, ease: 'power3.out' }),
              yTo: gsap.quickTo(el, 'y', { duration: 0.85, ease: 'power3.out' }),
            })
          );

          const onMove = (e: MouseEvent) => {
            const rect = heroSection.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            depthEls.forEach((item) => {
              item.xTo(nx * item.depth);
              item.yTo(ny * item.depth);
            });
          };

          const onLeave = () => {
            depthEls.forEach((item) => {
              item.xTo(0);
              item.yTo(0);
            });
          };

          heroSection.addEventListener('mousemove', onMove);
          heroSection.addEventListener('mouseleave', onLeave);
          cleanupMouse.push(() => {
            heroSection.removeEventListener('mousemove', onMove);
            heroSection.removeEventListener('mouseleave', onLeave);
          });
        }
      }

      // General section scroll parallax layers
      gsap.utils.toArray<HTMLElement>('[data-parallax-y]').forEach((el) => {
        const amount = Number(el.dataset.parallaxY || -12);
        gsap.fromTo(
          el,
          { yPercent: -amount / 2 },
          {
            yPercent: amount / 2,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      });

      // Section reveals
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 30,
          opacity: 0,
          duration: 0.85,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });

      // Staggered product/category cards per grid
      gsap.utils.toArray<HTMLElement>('[data-stagger-grid]').forEach((grid) => {
        const cards = grid.querySelectorAll('[data-animate="card"]');
        if (!cards.length) return;
        gsap.from(cards, {
          y: 28,
          opacity: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: grid,
            start: 'top 84%',
            once: true,
          },
        });
      });
    }, root);

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafId);
      cleanupMouse.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
