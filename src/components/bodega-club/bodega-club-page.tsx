"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type PointerEvent,
  type RefObject,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Coffee,
  Gift,
  Moon,
  Sun,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { RegistrationDialog } from "./registration-dialog";
import { BENEFITS, FAQS, REWARDS } from "./club-data";
import heroImage from "../../../public/bodega-club/desayuno-editorial.webp";
import rewardsImage from "../../../public/bodega-club/recompensas-bodega-club.webp";
import communityImage from "../../../public/bodega-club/comunidad-bodega-club.webp";
import tableImage from "../../../public/bodega-club/hero-bodega-club.webp";
import heroMobileImage from "../../../public/bodega-club/desayuno-editorial-mobile.webp";
import tableMobileImage from "../../../public/bodega-club/mesa-club-mobile.webp";
import rewardsMobileImage from "../../../public/bodega-club/recompensas-club-mobile.webp";
import "./club-editorial.css";

const EASE = [0.22, 1, 0.36, 1] as const;
const LOGIN = "/login?returnTo=%2Fmi-club";
type Theme = "day" | "night";

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

/** Match server markup during hydration before applying the device preference. */
function useClubReducedMotion() {
  const reduce = useReducedMotion();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    clientSnapshot,
    serverSnapshot,
  );
  return hydrated && Boolean(reduce);
}

/** Server HTML stays visible. Viewport entrances enhance an already readable page. */
function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useClubReducedMotion();
  // Headings remain still; photographs settle in, sibling lists rise in sequence.
  const heading = className.includes("heading");
  const photo = className.includes("photo");
  return (
    <motion.div
      className={className}
      initial={false}
      whileInView={
        reduce || heading
          ? undefined
          : photo
            ? { scale: [0.96, 1], opacity: [0.7, 1] }
            : { y: [28, 0], opacity: [0.45, 1] }
      }
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.85, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function JoinButton({
  onJoin,
  compact = false,
}: {
  onJoin: () => void;
  compact?: boolean;
}) {
  const reduce = useClubReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 240, damping: 28 });
  const springY = useSpring(y, { stiffness: 240, damping: 28 });
  function follow(event: PointerEvent<HTMLButtonElement>) {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - rect.left - rect.width / 2) * 0.1);
    y.set((event.clientY - rect.top - rect.height / 2) * 0.15);
  }
  return (
    <motion.button
      type="button"
      className={`bc-button bc-button-primary${compact ? " bc-button-compact" : ""}`}
      onClick={onJoin}
      onPointerMove={follow}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      style={{ x: reduce ? 0 : springX, y: reduce ? 0 : springY }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
    >
      Únete al club{" "}
      <span className="bc-button-arrow">
        <ArrowUpRight size={18} aria-hidden="true" />
      </span>
    </motion.button>
  );
}

function Brand({ club = false }: { club?: boolean }) {
  return (
    <Link href="/" className="bc-brand" title="Ir a la página principal">
      <span className="bc-brand-mark">
        <Image src="/logo-bodega.png" alt="" width={34} height={34} />
      </span>
      <span>La Bodega{club && <small>Bodega Club</small>}</span>
    </Link>
  );
}

function ClubNav({
  theme,
  toggle,
  onJoin,
}: {
  theme: Theme;
  toggle: () => void;
  onJoin: () => void;
}) {
  const reduce = useClubReducedMotion();
  return (
    <header className="bc-nav">
      <nav
        className="bc-container bc-nav-inner"
        aria-label="Navegación principal"
      >
        <Brand club />
        <div className="bc-nav-links">
          <Link href="/">Inicio</Link>
          <a href="#beneficios">Recompensas</a>
          <a href="#experiencias">Experiencias</a>
          <span aria-current="page">Bodega Club</span>
        </div>
        <div className="bc-nav-actions">
          <button
            type="button"
            className="bc-theme"
            onClick={toggle}
            aria-label={
              theme === "day" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"
            }
          >
            <motion.span
              key={theme}
              initial={false}
              animate={
                reduce ? undefined : { rotate: [-45, 0], scale: [0.7, 1] }
              }
              transition={{ duration: 0.35, ease: EASE }}
            >
              {theme === "day" ? <Moon size={18} /> : <Sun size={18} />}
            </motion.span>
          </button>
          <Link className="bc-login" href={LOGIN}>
            Iniciar sesión <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <div className="bc-nav-join">
            <JoinButton onJoin={onJoin} compact />
          </div>
        </div>
      </nav>
    </header>
  );
}

/** Overscanned photography moves independently of the content, without scroll handlers. */
function ParallaxBackdrop({
  target,
  image,
  portrait,
  priority = false,
}: {
  target: RefObject<HTMLElement | null>;
  image: typeof heroImage;
  portrait: typeof heroImage;
  priority?: boolean;
}) {
  const reduce = useClubReducedMotion();
  const { scrollYProgress } = useScroll({
    target,
    offset: ["start end", "end start"],
  });
  const travel = useTransform(scrollYProgress, [0, 1], [-110, 110]);
  const y = useSpring(travel, { stiffness: 100, damping: 35, restDelta: 0.1 });
  const scale = useTransform(scrollYProgress, [0, 1], [1.1, 1.02]);
  return (
    <div className="bc-scene-background" aria-hidden="true">
      <motion.div
        className="bc-scene-image"
        style={{ y: reduce ? 0 : y, scale: reduce ? 1 : scale }}
      >
        <picture>
          <source
            media="(max-width: 767px)"
            srcSet={portrait.src}
            type="image/webp"
          />
          <Image
            src={image}
            alt=""
            fill
            sizes="100vw"
            placeholder="blur"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
          />
        </picture>
      </motion.div>
      <div className="bc-scene-wash" />
    </div>
  );
}

function ClubHero({ onJoin }: { onJoin: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useClubReducedMotion();
  return (
    <section ref={ref} className="bc-hero-stage">
      <ParallaxBackdrop
        target={ref}
        image={heroImage}
        portrait={heroMobileImage}
        priority
      />
      <div className="bc-container bc-hero-content">
        <div className="bc-hero-copy">
          <motion.p
            className="bc-eyebrow"
            initial={false}
            animate={reduce ? undefined : { opacity: [0.4, 1], y: [12, 0] }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            Tu lugar. Tu club.
          </motion.p>
          <h1 aria-label="Todo lo bueno de volver.">
            {["Todo lo bueno", "de volver."].map((line, i) => (
              <span className="bc-title-line" aria-hidden="true" key={line}>
                <motion.span
                  initial={false}
                  animate={reduce ? undefined : { y: [55, 0], rotate: [2, 0] }}
                  transition={{ duration: 1.05, delay: i * 0.13, ease: EASE }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p
            className="bc-hero-description"
            initial={false}
            animate={reduce ? undefined : { opacity: [0.3, 1], y: [18, 0] }}
            transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
          >
            Suma puntos en cada compra y cámbialos por café, pan, postres y
            experiencias.
          </motion.p>
          <motion.div
            className="bc-hero-actions"
            initial={false}
            animate={reduce ? undefined : { opacity: [0.4, 1], y: [18, 0] }}
            transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
          >
            <JoinButton onJoin={onJoin} />
            <a className="bc-text-link" href="#beneficios">
              Ver recompensas <ArrowDown size={17} aria-hidden="true" />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
function ClubPromise() {
  return (
    <section
      className="bc-container bc-promise"
      aria-label="Beneficios de la membresía"
    >
      {[
        {
          Icon: Check,
          title: "Ser parte es gratis",
          text: "Sin costo de membresía.",
        },
        {
          Icon: Coffee,
          title: "Cada visita cuenta",
          text: "En todas nuestras sucursales.",
        },
        {
          Icon: Gift,
          title: "Premios que se disfrutan",
          text: "Café, pan y mucho más.",
        },
      ].map(({ Icon, title, text }, i) => (
        <Reveal key={title} delay={i * 0.1}>
          <div className="bc-promise-item">
            <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </div>
        </Reveal>
      ))}
    </section>
  );
}

function Rewards() {
  const [selected, setSelected] = useState(0);
  const reduce = useClubReducedMotion();
  const reward = REWARDS[selected];
  return (
    <section id="beneficios" className="bc-rewards bc-container bc-section">
      <Reveal className="bc-section-heading">
        <p className="bc-eyebrow">El gusto de ser parte</p>
        <h2>Tus puntos saben bien.</h2>
        <p>
          Desde un café de la casa hasta tu próximo desayuno. Tú eliges qué
          disfrutar.
        </p>
      </Reveal>
      <div className="bc-reward-layout">
        <Reveal className="bc-reward-photo">
          <motion.div
            className="bc-reward-photo-inner"
            animate={{ scale: reduce ? 1 : [1, 1.07, 1], x: 0 }}
            key={selected}
            transition={{ duration: 1.1, ease: EASE }}
          >
            <Image
              src={rewardsImage}
              alt="Selección de café, panes, postres y desayunos de La Bodega"
              fill
              placeholder="blur"
              sizes="(max-width: 767px) 100vw, 55vw"
            />
          </motion.div>
        </Reveal>
        <div className="bc-reward-picker">
          <div
            className="bc-reward-options"
            role="group"
            aria-label="Explora ejemplos de recompensas"
          >
            {REWARDS.map(({ name, points, Icon }, index) => (
              <motion.button
                key={name}
                type="button"
                aria-pressed={selected === index}
                aria-controls="club-reward-detail"
                onClick={() => setSelected(index)}
                className="bc-reward-option"
                whileTap={reduce ? undefined : { scale: 0.98 }}
              >
                {selected === index && (
                  <motion.span
                    className="bc-reward-highlight"
                    layoutId="club-reward-highlight"
                    transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
                  />
                )}
                <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
                <span>{name}</span>
                <span className="bc-reward-points">
                  {points} <small>pts</small>
                </span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </motion.button>
            ))}
          </div>
          <div
            className="bc-reward-detail"
            id="club-reward-detail"
            aria-live="polite"
            aria-atomic="true"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selected}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <span className="bc-reward-detail-number">
                  {reward.points}
                  <small> puntos</small>
                </span>
                <p>{reward.note}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <p className="bc-disclaimer">
            Ejemplos de recompensas. Un punto ilustrativo por cada dólar
            consumido. Consulta la disponibilidad en tu cuenta.
          </p>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    title: "Únete al club",
    text: "Crea tu cuenta con tu cédula, correo y una contraseña. Tu membresía es gratuita.",
  },
  {
    title: "Suma con cada compra",
    text: "Indica el WhatsApp asociado a tu cuenta al pagar en nuestras sucursales.",
  },
  {
    title: "Canjea lo que te gusta",
    text: "Consulta tus puntos y elige una recompensa disponible antes de pagar.",
  },
];

function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useClubReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 75%", "end 70%"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section ref={ref} className="bc-how-stage">
      <ParallaxBackdrop
        target={ref}
        image={tableImage}
        portrait={tableMobileImage}
      />
      <div className="bc-how bc-container bc-section">
        <div>
          <h2>Volver también suma.</h2>
          <p className="bc-how-intro">
            De tu primera visita a tu próximo premio.
          </p>
        </div>
        <div className="bc-step-list">
          <div className="bc-step-track" aria-hidden="true">
            <motion.span style={{ scaleX: reduce ? 1 : lineScale }} />
          </div>
          {STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.13} className="bc-step">
              <span className="bc-step-number">0{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Benefits() {
  const reduce = useClubReducedMotion();
  return (
    <section className="bc-benefits bc-container bc-section">
      <div className="bc-benefits-intro">
        <Reveal>
          <h2>
            Hay detalles
            <br />
            que son para ti.
          </h2>
          <p>
            El café de siempre, con algo más. Ser del club también tiene estos
            gustos.
          </p>
          <Link className="bc-text-link" href={LOGIN}>
            Iniciar sesión <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </Reveal>
        <Reveal className="bc-benefit-still">
          <Image
            src={heroImage}
            alt="Pan y café recién servidos"
            fill
            sizes="(max-width: 767px) 100vw, 30vw"
            placeholder="blur"
          />
        </Reveal>
      </div>
      <div className="bc-benefit-list">
        {BENEFITS.map(({ title, description, Icon }, i) => (
          <Reveal key={title} delay={(i % 2) * 0.08}>
            <motion.article
              className="bc-benefit"
              whileHover={reduce ? undefined : { x: 6 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <span className="bc-benefit-icon">
                <Icon size={28} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </motion.article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Community() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useClubReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [1.12, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [-25, 25]);
  return (
    <section ref={ref} id="experiencias" className="bc-community bc-section">
      <div className="bc-container">
        <Reveal className="bc-community-heading">
          <h2>
            La Bodega también
            <br />
            se comparte.
          </h2>
          <p>
            Degustaciones, talleres y lanzamientos para conocer lo que hacemos y
            a quienes vuelven a la mesa.
          </p>
        </Reveal>
        <div className="bc-community-photo">
          <motion.div
            className="bc-photo-inner"
            style={{ scale: reduce ? 1 : scale, y: reduce ? 0 : y }}
          >
            <Image
              src={communityImage}
              fill
              placeholder="blur"
              sizes="(max-width: 1400px) 95vw, 1280px"
              alt="Miembros compartiendo pan y café con el panadero de La Bodega"
            />
          </motion.div>
        </div>
        <div className="bc-community-types">
          {["Degustaciones", "Talleres", "Lanzamientos", "Encuentros"].map(
            (item, i) => (
              <Reveal key={item} delay={i * 0.08}>
                <span>{item}</span>
              </Reveal>
            ),
          )}
        </div>
      </div>
    </section>
  );
}

function ClubFaq() {
  return (
    <section className="bc-faq bc-container bc-section">
      <Reveal className="bc-section-heading">
        <h2>Lo importante, claro.</h2>
        <p>Todo lo que necesitas saber antes de ser parte.</p>
      </Reveal>
      <Accordion defaultValue={["faq-0"]} className="bc-faq-list">
        {FAQS.map((faq, i) => (
          <AccordionItem key={faq.question} value={`faq-${i}`}>
            <AccordionTrigger>{faq.question}</AccordionTrigger>
            <AccordionContent>{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

function Closing({ onJoin }: { onJoin: () => void }) {
  const reduce = useClubReducedMotion();
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} className="bc-closing-stage">
      <ParallaxBackdrop
        target={ref}
        image={rewardsImage}
        portrait={rewardsMobileImage}
      />
      <Reveal className="bc-closing bc-container bc-section">
        <motion.div
          className="bc-closing-icon"
          whileInView={reduce ? undefined : { rotate: [-15, 8, 0] }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          <Gift size={35} strokeWidth={1.5} aria-hidden="true" />
        </motion.div>
        <h2>
          Tu próxima visita
          <br />
          ya puede sumar.
        </h2>
        <p>Regístrate gratis y recibe tu beneficio de bienvenida.</p>
        <div className="bc-closing-actions">
          <JoinButton onJoin={onJoin} />
          <Link className="bc-text-link" href={LOGIN}>
            Iniciar sesión <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bc-footer bc-container">
      <div className="bc-footer-top">
        <Brand />
        <nav aria-label="Enlaces del pie">
          <Link href="/#carta">Carta</Link>
          <Link href="/#historia">Historia</Link>
          <Link href="/#visitanos">Visítanos</Link>
          <Link href="/feedback">Cuéntanos tu experiencia</Link>
        </nav>
      </div>
      <div className="bc-footer-bottom">
        <span>© 2026 La Bodega. Puerto Ordaz, Venezuela.</span>
        <div>
          <Link href="/politica-de-privacidad">Privacidad</Link>
          <Link href="/condiciones-del-servicio">Condiciones</Link>
        </div>
      </div>
    </footer>
  );
}

export function BodegaClubPage() {
  const [theme, setTheme] = useState<Theme>("day");
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [referralCode, setReferralCode] = useState<string>();
  useEffect(() => {
    try {
      const saved = localStorage.getItem("labodega-theme");
      if (saved === "day" || saved === "night") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the shared brand preference after hydration
        setTheme(saved);
      }
    } catch {
      /* The default remains usable without storage. */
    }
    const code = new URLSearchParams(window.location.search)
      .get("ref")
      ?.trim()
      .toUpperCase();
    if ((code && /^[A-F0-9]{12}$/.test(code)) || new URLSearchParams(window.location.search).get("registro") === "1") {
      const timer = window.setTimeout(() => {
        setReferralCode(code && /^[A-F0-9]{12}$/.test(code) ? code : undefined);
        setRegistrationOpen(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);
  function toggleTheme() {
    setTheme((current) => {
      const next = current === "day" ? "night" : "day";
      try {
        localStorage.setItem("labodega-theme", next);
      } catch {
        /* Storage is optional. */
      }
      return next;
    });
  }
  const join = () => setRegistrationOpen(true);
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: EASE }}>
      <div className={`${theme === "day" ? "day " : ""}club-page bc-page`}>
        <a className="club-skip-link" href="#club-main">
          Ir al contenido
        </a>
        <ClubNav theme={theme} toggle={toggleTheme} onJoin={join} />
        <main id="club-main" tabIndex={-1}>
          <ClubHero onJoin={join} />
          <ClubPromise />
          <Rewards />
          <HowItWorks />
          <Benefits />
          <Community />
          <ClubFaq />
          <Closing onJoin={join} />
        </main>
        <Footer />
        <RegistrationDialog
          open={registrationOpen}
          onOpenChange={setRegistrationOpen}
          theme={theme}
          referralCode={referralCode}
        />
      </div>
    </MotionConfig>
  );
}
