import { useEffect, useRef } from "react";
import { useFinePointer, usePrefersReducedMotion } from "../../hooks/useEnvironment";

/**
 * Restrained desktop cursor: a precise dot with a lagging ring.
 * Zones marked data-native-cursor (tables, form controls) keep the OS cursor.
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const enabled = fine && !reduced;

  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    document.documentElement.classList.add("has-cursor");

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let frame = 0;
    let visible = false;

    const setVisibility = (value: boolean) => {
      visible = value;
      dot.style.opacity = value ? "1" : "0";
      ring.style.opacity = value ? "1" : "0";
    };
    setVisibility(false);

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!visible) setVisibility(true);
      const target = event.target as HTMLElement | null;
      const native = Boolean(target?.closest("[data-native-cursor]"));
      dot.style.display = native ? "none" : "block";
      ring.style.display = native ? "none" : "block";
    };

    const onOver = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const interactive = target?.closest(
        "a, button, [data-hover], input, select, label"
      );
      ring.classList.toggle("is-hovering", Boolean(interactive));
    };

    const onLeave = () => setVisibility(false);
    const onEnter = () => setVisibility(true);

    const tick = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      dot.style.transform = `translate3d(${x - 2.5}px, ${y - 2.5}px, 0)`;
      ring.style.transform = `translate3d(${rx - ring.offsetWidth / 2}px, ${
        ry - ring.offsetHeight / 2
      }px, 0)`;
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    frame = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
    </>
  );
}

export function Grain() {
  return <div className="grain" aria-hidden="true" />;
}