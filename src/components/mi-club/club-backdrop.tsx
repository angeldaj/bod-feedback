"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";
import { useClubMotionPaused } from "../club-motion";

export function ClubBackdrop({
  paused,
  seasonal = false,
}: {
  paused: boolean;
  seasonal?: boolean;
}) {
  const reduce = useReducedMotion();
  const lightweight = useClubMotionPaused();
  const moving = !paused && !reduce && !lightweight;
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
            style={{ y: 0 }}
          >
            <svg
              className="ham-starburst ham-starburst-left"
              viewBox="0 0 360 360"
              fill="none"
            >
              <circle cx="180" cy="180" r="142" />
              <circle cx="180" cy="180" r="96" strokeDasharray="3 9" />
              <path d="M180 18V342M18 180H342M66 66L294 294M294 66L66 294" />
            </svg>
            <svg
              className="ham-starburst ham-starburst-right"
              viewBox="0 0 360 360"
              fill="none"
            >
              <circle cx="180" cy="180" r="150" />
              <circle cx="180" cy="180" r="108" strokeDasharray="2 10" />
              <path d="M180 24V336M24 180H336" />
            </svg>
            <div className="ham-backdrop-type">
              2027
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
