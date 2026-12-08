"use client";

import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

/** Conta de zero até o valor quando entra na tela. */
export default function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduceMotion) return;
    const controls = animate(0, value, {
      duration: 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (current) => {
        el.textContent = String(Math.round(current));
      },
    });
    return () => {
      controls.stop();
      el.textContent = String(value);
    };
  }, [inView, reduceMotion, value]);

  return (
    <span ref={ref} suppressHydrationWarning>
      {value}
    </span>
  );
}
