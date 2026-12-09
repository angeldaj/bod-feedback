"use client";

import React, { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useScroll,
  useTransform,
  useReducedMotion,
} from "motion/react";
import Image from "next/image";

/** Only the artwork moves. Text, hit areas and native touch scrolling stay fixed. */
export function BentoArtwork({ kind }: { kind: "wallet" | "level" | "games" }) {
  const ref = useRef<HTMLSpanElement>(null),
    reduce = useReducedMotion();
  const px = useMotionValue(0),
    py = useMotionValue(0),
    x = useSpring(px, { stiffness: 105, damping: 25 }),
    pointerY = useSpring(py, { stiffness: 105, damping: 25 });
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const scrollY = useTransform(scrollYProgress, [0, 1], [68, -68]),
    y = useTransform(() => scrollY.get() + pointerY.get()),
    rotate = useTransform(scrollYProgress, [0, 1], [-9, 9]);
  useEffect(() => {
    const card = ref.current?.parentElement;
    if (
      !card ||
      reduce ||
      !matchMedia("(hover:hover) and (pointer:fine)").matches
    )
      return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      px.set(((e.clientX - r.left - r.width / 2) / r.width) * 44);
      py.set(((e.clientY - r.top - r.height / 2) / r.height) * 32);
    };
    const leave = () => {
      px.set(0);
      py.set(0);
    };
    card.addEventListener("pointermove", move, { passive: true });
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, [reduce, px, py]);
  return (
    <span
      className={`bento-art bento-art-${kind}`}
      ref={ref}
      aria-hidden="true"
    >
      <motion.span
        className="bento-art-depth"
        style={reduce ? { x: 0, y: 0, rotate: 0 } : { x, y, rotate }}
      >
        <Image
          src={`/club/essential/${kind === "wallet" ? "coffee" : kind === "level" ? "bread" : "games"}.webp`}
          alt=""
          fill
          sizes="(max-width: 767px) 100vw, 45vw"
          className="club-bento-photo"
        />
      </motion.span>
      <span className="bento-art-shade" />
    </span>
  );
}
