"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";

export function ClubBackdrop({
  paused,
  seasonal = false,
}: {
  paused: boolean;
  seasonal?: boolean;
}) {
  const reduce = useReducedMotion();
  const moving = !paused && !reduce;
  const { scrollY } = useScroll();
  const drift = useTransform(scrollY, [0, 2400], [0, -150], { clamp: true });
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
      {seasonal && (
        <>
          <div className="ham-backdrop-ribbon" />
          <motion.div
            className="ham-backdrop-engraving"
            style={{ y: moving ? drift : 0 }}
          >
            <svg
              className="ham-wheat ham-wheat-left"
              viewBox="0 0 240 600"
              fill="none"
            >
              <path d="M100 590C90 420 142 230 126 30" />
              {Array.from({ length: 9 }, (_, i) => (
                <g
                  key={i}
                  transform={`translate(${126 - i * 2} ${65 + i * 40}) rotate(${i * 2})`}
                >
                  <path d="M0 25C-44 16-65-15-53-42C-20-29-2-9 0 25Z" />
                  <path d="M0 25C44 16 65-15 53-42C20-29 2-9 0 25Z" />
                  <path d="M-53-42-68-71M53-42 68-71" />
                </g>
              ))}
            </svg>
            <svg
              className="ham-wheat ham-wheat-right"
              viewBox="0 0 240 600"
              fill="none"
            >
              <path d="M100 590C90 420 142 230 126 30" />
              {Array.from({ length: 9 }, (_, i) => (
                <g
                  key={i}
                  transform={`translate(${126 - i * 2} ${65 + i * 40}) rotate(${i * 2})`}
                >
                  <path d="M0 25C-44 16-65-15-53-42C-20-29-2-9 0 25ZM0 25C44 16 65-15 53-42C20-29 2-9 0 25Z" />
                  <path d="M-53-42-68-71M53-42 68-71" />
                </g>
              ))}
            </svg>
            <div className="ham-backdrop-type">
              DICIEMBRE
              <br />
              EN LA CASA.
            </div>
          </motion.div>
          <div className="ham-backdrop-grain" />
        </>
      )}
    </div>
  );
}
