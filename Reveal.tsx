import { useLayoutEffect, useRef } from "react";
import type { ElementType, ReactNode } from "react";
import { gsap, ScrollTrigger } from "../../lib/gsap";
import { usePrefersReducedMotion } from "../../hooks/useEnvironment";

interface RevealWordsProps {
  lines: string[];
  className?: string;
  lineClassName?: string;
  as?: ElementType;
  delay?: number;
  start?: string;
  /** Optional per-line extra classes (e.g. serif italic accent). */
  accentLine?: number;
  accentClassName?: string;
}

/** Masked, staggered word reveal for editorial headlines. */
export function RevealWords({
  lines,
  className = "",
  lineClassName = "",
  as: Tag = "h2",
  delay = 0,
  start = "top 84%",
  accentLine,
  accentClassName = "font-serif-i text-electric",
}: RevealWordsProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = el.querySelectorAll<HTMLElement>(".reveal-word");

    if (reduced) {
      gsap.set(words, { yPercent: 0, opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { yPercent: 115, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.15,
          ease: "power4.out",
          stagger: 0.045,
          delay,
          scrollTrigger: {
            trigger: el,
            start,
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [reduced, delay, start]);

  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {lines.map((line, lineIndex) => (
        <span
          key={`${line}-${lineIndex}`}
          className={`reveal-mask block ${lineClassName} ${
            accentLine === lineIndex ? accentClassName : ""
          }`}
        >
          {line.split(" ").map((word, wordIndex) => (
            <span key={`${word}-${wordIndex}`} className="reveal-word">
              {word}
              {wordIndex < line.split(" ").length - 1 ? "\u00A0" : ""}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  y?: number;
  delay?: number;
  duration?: number;
  start?: string;
  as?: ElementType;
}

/** Quiet fade/translate reveal for body content. */
export function Reveal({
  children,
  className = "",
  y = 28,
  delay = 0,
  duration = 1,
  start = "top 88%",
  as: Tag = "div",
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      gsap.set(el, { opacity: 1, y: 0 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start, once: true },
        }
      );
    }, el);
    return () => ctx.revert();
  }, [reduced, y, delay, duration, start]);

  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  );
}

/** Counts a number up when scrolled into view. */
export function CountUp({
  value,
  format,
  className = "",
  duration = 1.8,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.textContent = format(value);
      return;
    }
    const state = { n: 0 };
    el.textContent = format(0);
    const tween = gsap.to(state, {
      n: value,
      duration,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 86%", once: true },
      onUpdate: () => {
        el.textContent = format(state.n);
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [value, format, duration, reduced]);

  return <span ref={ref} className={className} />;
}

export { ScrollTrigger };