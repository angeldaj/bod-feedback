"use client";

import { motion, useReducedMotion } from "motion/react";

export function ClubBackdrop({ paused }: { paused: boolean }) {
  const reduce = useReducedMotion();
  const moving = !paused && !reduce;
  return (
    <div className="club-backdrop" aria-hidden="true" data-paused={!moving}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className={`club-light club-light-${i}`}
          animate={
            moving
              ? {
                  x: ["-8%", "18%", "-8%"],
                  y: ["-12%", "16%", "-12%"],
                  rotate: [i * 30, i * 30 + 65, i * 30],
                  scale: [1, 1.18, 1],
                }
              : { x: "0%", y: "0%", rotate: i * 30, scale: 1 }
          }
          transition={
            moving
              ? { duration: 16 + i * 5, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0 }
          }
        />
      ))}
      <div className="club-light-lines" />
    </div>
  );
}
