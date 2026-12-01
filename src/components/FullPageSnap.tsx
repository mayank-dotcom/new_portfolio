'use client';

import { useEffect } from 'react';

export default function FullPageSnap() {
  useEffect(() => {
    let locked = false;
    let lockTimer: number | null = null;
    let touchStartY = 0;
    let heroBottomSeen = false;
    let lastHeroTs = 0;

    const getSections = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.snap-section'));

    const snapToY = (targetY: number) => {
      locked = true;
      if (lockTimer !== null) window.clearTimeout(lockTimer);
      window.scrollTo({
        top: targetY,
        behavior: 'smooth',
      });
      lockTimer = window.setTimeout(() => {
        locked = false;
      }, 600);
    };

    const handleStep = (dir: 1 | -1) => {
      const sections = getSections();
      if (sections.length < 2) return;

      const hero = sections[0];
      const exp = sections[1];
      const proj = sections[2];
      const footer = sections[3];
      const y = window.scrollY;
      const expTop = exp.offsetTop;
      const projTop = proj ? proj.offsetTop : Number.POSITIVE_INFINITY;
      const footerTop = footer ? footer.offsetTop : Number.POSITIVE_INFINITY;
      const heroBottomY = Math.max(0, hero.offsetTop + hero.offsetHeight - window.innerHeight);

      // Currently in Footer section (4th section)
      if (footer && y >= footerTop - 40) {
        if (dir < 0 && proj) {
          snapToY(projTop);
        }
        return;
      }

      // Currently in Projects section (3rd section)
      if (proj && y >= projTop - 40) {
        if (dir > 0 && footer) {
          snapToY(footerTop);
        } else if (dir < 0) {
          snapToY(expTop);
        }
        return;
      }

      // Currently in Experience section (2nd section)
      if (y >= expTop - 40) {
        if (dir > 0 && proj) {
          snapToY(projTop);
        } else if (dir < 0) {
          heroBottomSeen = false;
          snapToY(0);
        }
        return;
      }

      // Currently in Hero section
      if (dir > 0) {
        const now = performance.now();
        // Ignore rapid momentum ticks from the same single flick (< 220ms)
        if (now - lastHeroTs < 220) {
          lastHeroTs = now;
          return;
        }
        lastHeroTs = now;

        // 1st scroll down: bring Hero all the way to its bottom edge (or wait for 2nd scroll if Hero fits 100vh)
        if (heroBottomY > 12 && y < heroBottomY - 8) {
          heroBottomSeen = true;
          snapToY(heroBottomY);
          return;
        }
        if (!heroBottomSeen) {
          heroBottomSeen = true;
          if (heroBottomY > 0) snapToY(heroBottomY);
          return;
        }

        // 2nd scroll down: snap full-screen to Experience
        heroBottomSeen = false;
        snapToY(expTop);
      } else {
        // Scroll up inside Hero returns cleanly to top of Hero
        heroBottomSeen = false;
        if (y > 4) snapToY(0);
      }
    };

    const isMobileViewport = () => window.innerWidth < 768;

    const onWheel = (e: WheelEvent) => {
      if (isMobileViewport()) return;
      if (e.ctrlKey || Math.abs(e.deltaY) < 4) return;
      if (document.querySelector('[role="dialog"]')) return;
      const sections = getSections();
      if (sections.length < 2) return;
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      const y = window.scrollY;
      const expTop = sections[1].offsetTop;

      // Allow normal edge bounds when already at top of Hero scrolling up or bottom of Experience scrolling down
      if (y <= 2 && dir < 0) return;
      if (y >= expTop - 40 && dir > 0) return;

      e.preventDefault();
      if (locked) return;
      handleStep(dir);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (isMobileViewport()) return;
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isMobileViewport() || locked || e.changedTouches.length !== 1) return;
      if (document.querySelector('[role="dialog"]')) return;
      const dy = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(dy) < 40) return;
      handleStep(dy > 0 ? 1 : -1);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      if (lockTimer !== null) window.clearTimeout(lockTimer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  return null;
}
