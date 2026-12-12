"use client";

import { useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";

const QUERY = "(prefers-reduced-motion: reduce), (hover: none), (pointer: coarse)";
function subscribe(change: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", change);
  document.addEventListener("visibilitychange", change);
  return () => {
    query.removeEventListener("change", change);
    document.removeEventListener("visibilitychange", change);
  };
}
const snapshot = () => document.hidden || window.matchMedia(QUERY).matches;
const serverSnapshot = () => true;

/** Decorative motion runs only on a visible page with a fine pointer. */
export function useClubMotionPaused() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

type PhotoProps = {
  target: RefObject<HTMLElement | null>;
  className: string;
  children: ReactNode;
  startAtTop?: boolean;
};
function MovingPhoto({ target, className, children, startAtTop }: PhotoProps) {
  const { scrollYProgress } = useScroll({
    target,
    offset: startAtTop ? ["start start", "end start"] : ["start end", "end start"],
  });
  const travel = useTransform(scrollYProgress, [0, 1], startAtTop ? [0, 42] : [-110, 110]);
  const y = useSpring(travel, { stiffness: 100, damping: 35 });
  const scale = useTransform(scrollYProgress, [0, 1], startAtTop ? [1.01, 1.08] : [1.1, 1.02]);
  return <motion.div className={className} style={{ y, scale }}>{children}</motion.div>;
}
export function ResponsiveClubPhoto(props: PhotoProps) {
  const paused = useClubMotionPaused();
  // The static branch mounts no scroll/spring subscriptions on touch devices.
  return paused ? <div className={props.className}>{props.children}</div> : <MovingPhoto {...props} />;
}
