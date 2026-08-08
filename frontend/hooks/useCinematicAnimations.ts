import { useEffect, useRef, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";

/* ─── Page Transition Animations ─── */
export function usePageFadeIn(): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(
      ref.current,
      { opacity: 0, y: 24, filter: "blur(6px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, ease: "power3.out" }
    );
  }, []);
  return ref;
}

/* ─── Stagger Section Reveals ─── */
export function useStaggerReveal(selector: string, options?: {
  stagger?: number;
  threshold?: number;
  once?: boolean;
}) {
  const { stagger = 0.08, threshold = 0.15, once = true } = options ?? {};
  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);
    const els = document.querySelectorAll(selector);
    if (!els.length) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        els,
        { opacity: 0, y: 32, scale: 0.97 },
        {
          opacity: 1, y: 0, scale: 1,
          duration: 0.7, stagger,
          ease: "power3.out",
          scrollTrigger: {
            trigger: els[0].parentElement ?? els[0],
            start: `top-=${threshold * 100}% bottom`,
            once,
          },
        }
      );
    });
    return () => ctx.revert();
  }, [selector, stagger, threshold, once]);
}

/* ─── Counter Animation ─── */
export function useCounterAnimation(
  target: number,
  options?: { duration?: number; ease?: string }
) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const { duration = 1.5, ease = "power2.out" } = options ?? {};
  useEffect(() => {
    if (!ref.current) return;
    const obj = { val: 0 };
    gsap.to(obj, {
      val: target,
      duration,
      ease,
      onUpdate: () => {
        if (ref.current) ref.current.textContent = Math.round(obj.val).toLocaleString();
      },
    });
  }, [target, duration, ease]);
  return ref;
}

/* ─── 3D Tilt Effect ─── */
export function useTiltEffect(ref: React.RefObject<HTMLElement | null>, options?: {
  maxTilt?: number;
  scale?: number;
  speed?: number;
  glare?: boolean;
}) {
  const { maxTilt = 6, scale = 1.02, speed = 300, glare = true } = options ?? {};
  const glareEl = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      gsap.to(el, {
        rotationY: x * maxTilt,
        rotationX: -y * maxTilt,
        transformPerspective: 800,
        scale,
        duration: speed / 1000,
        ease: "power2.out",
      });
      if (glare && glareEl.current) {
        gsap.to(glareEl.current, {
          background: `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgba(255,255,255,0.08), transparent 60%)`,
          duration: speed / 1000,
          ease: "power2.out",
        });
      }
    },
    [ref, maxTilt, scale, speed, glare]
  );

  const handleMouseLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    gsap.to(el, {
      rotationY: 0,
      rotationX: 0,
      scale: 1,
      duration: 0.4,
      ease: "power2.out",
    });
    if (glareEl.current) {
      gsap.to(glareEl.current, { background: "transparent", duration: 0.4 });
    }
  }, [ref, glare]);

  return { handleMouseMove, handleMouseLeave, glareEl };
}

/* ─── Mouse-Follow Lighting ─── */
export function useMouseLighting(
  containerRef: React.RefObject<HTMLElement | null>,
  options?: { color?: string; size?: number }
) {
  const { color = "rgba(16, 121, 255, 0.04)", size = 300 } = options ?? {};

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--mouse-x", `${x}%`);
      el.style.setProperty("--mouse-y", `${y}%`);
      el.style.setProperty("--mouse-color", color);
      el.style.setProperty("--mouse-size", `${size}px`);
      el.style.setProperty("background", `radial-gradient(circle at ${x}% ${y}%, ${color}, transparent ${size * 0.5}px)`);
    },
    [containerRef, color, size]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => handleMouseMove(e);
    el.addEventListener("mousemove", onMove);
    return () => {
      el.removeEventListener("mousemove", onMove);
    };
  }, [containerRef, handleMouseMove]);
}
