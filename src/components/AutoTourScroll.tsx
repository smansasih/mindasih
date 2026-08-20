"use client";

import { useEffect } from "react";

export default function AutoTourScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let isCancelled = false;
    let animationFrameId: number | null = null;
    let timeoutId: NodeJS.Timeout | null = null;

    const stopScroll = () => {
      isCancelled = true;
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      removeInterruptListeners();
    };

    const interruptEvents = ["wheel", "touchstart", "pointerdown", "keydown"];
    const addInterruptListeners = () => {
      interruptEvents.forEach((evt) => {
        window.addEventListener(evt, stopScroll, { passive: true });
      });
    };

    const removeInterruptListeners = () => {
      interruptEvents.forEach((evt) => {
        window.removeEventListener(evt, stopScroll);
      });
    };

    // Easing function for smooth acceleration and deceleration
    const easeInOutQuad = (t: number) => {
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    };

    const animateScroll = (
      from: number,
      to: number,
      duration: number,
      onComplete?: () => void
    ) => {
      const startTime = performance.now();

      const step = (currentTime: number) => {
        if (isCancelled) return;

        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = easeInOutQuad(progress);

        window.scrollTo(0, from + (to - from) * ease);

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(step);
        } else if (onComplete && !isCancelled) {
          onComplete();
        }
      };

      animationFrameId = requestAnimationFrame(step);
    };

    // Initial brief delay to let layout and hero elements settle
    timeoutId = setTimeout(() => {
      if (isCancelled) return;

      const maxScroll =
        Math.max(
          document.body.scrollHeight,
          document.documentElement.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.offsetHeight
        ) - window.innerHeight;

      if (maxScroll <= 50) return;

      addInterruptListeners();

      // Smooth scroll from top to bottom
      animateScroll(0, maxScroll, 2200, () => {
        // Brief pause at the bottom to view the whole layout
        timeoutId = setTimeout(() => {
          if (isCancelled) return;

          // Smooth scroll back up to the top
          animateScroll(maxScroll, 0, 1800, () => {
            removeInterruptListeners();
          });
        }, 600);
      });
    }, 700);

    return () => {
      stopScroll();
    };
  }, []);

  return null;
}
