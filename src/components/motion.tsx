"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { fmt } from "@/lib/data";

/** Дэлгэцэнд орж ирэхэд зөөлөн гарч ирнэ */
export function Reveal({ children, delay = 0, as: Tag = "div", className = "" }: { children: ReactNode; delay?: number; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.reveal = "in";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} data-reveal="" className={className} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

/** Тоог 0-оос эцсийн утга хүртэл хөдөлгөөнтэй тоолно */
const formats = {
  int: (n: number) => String(Math.round(n)),
  money: fmt,
  percent: (n: number) => `${Math.round(n)}%`,
};

export function CountUp({ value, kind = "int", duration = 900 }: { value: number; kind?: keyof typeof formats; duration?: number }) {
  const format = formats[kind];
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span suppressHydrationWarning>{format(shown)}</span>;
}
