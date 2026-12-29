"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Flame, SearchX, Wallet } from "lucide-react";
import type { ClubReward } from "@/lib/club-api";
import { useClub } from "../club-provider";
import { categoryTone, fmtPts, rewardIcon } from "../club-visuals";
import { ImageSlot, Skeleton } from "../pieces";

const ALL = "Todo";

function categoryFallbackPhoto(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("postre") || c.includes("dulce") || c.includes("torta")) {
    return "/club/essential/dessert.webp";
  }
  if (c.includes("bebida") || c.includes("caf") || c.includes("jugo")) {
    return "/club/essential/coffee.webp";
  }
  return "/club/essential/bread.webp";
}

function RewardCard({
  reward,
  balance,
  featured,
  priority,
  armed,
  busy,
  onPress,
}: {
  reward: ClubReward;
  balance: number;
  featured: boolean;
  priority: boolean;
  armed: boolean;
  busy: boolean;
  onPress: (reward: ClubReward, el: HTMLButtonElement) => void;
}) {
  const reduce = useReducedMotion();
  const ok = balance >= reward.points;
  const missing = Math.max(0, reward.points - balance);
  const pct = reward.points > 0 ? Math.max(0, Math.min(100, Math.round((balance / reward.points) * 100))) : 0;
  return (
    <motion.article
      initial={false}
      whileInView={reduce ? undefined : { opacity: [0.85, 1], y: [14, 0] }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={`rc${featured ? " feat" : ""}`}
      data-locked={!ok}
    >
      <div className="rc-media">
        <ImageSlot
          tone={categoryTone(reward.category)}
          icon={rewardIcon(reward.name, reward.category)}
          caption={reward.name.toLowerCase()}
          src={reward.imageUrl}
          fallbackSrc={categoryFallbackPhoto(reward.category)}
          eager
          priority={priority}
        />
        <span className="rc-cost">
          {fmtPts(reward.points)}
          <small>pts</small>
        </span>
      </div>
      <div className="rc-body">
        {featured ? (
          <span className="rc-flag">
            <Flame aria-hidden="true" />
            El más pedido
          </span>
        ) : (
          <span className="rc-cat">{reward.category}</span>
        )}
        <h3>{reward.name}</h3>
        <p>{reward.description}</p>
        {ok ? null : (
          <div className="rc-prog">
            <div className="track" role="progressbar" aria-label={`Progreso hacia ${reward.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <span style={{ width: `${pct}%`, minWidth: pct > 0 ? 6 : 0 }} />
            </div>
            <div className="rc-prog-meta">
              <small>Te faltan {fmtPts(missing)} pts</small>
              <span className="rc-prog-pct tab-nums">{pct}%</span>
            </div>
          </div>
        )}
        <button
          type="button"
          className={`btn btn-sm ${ok ? "btn-pop" : "btn-ghost"}${armed ? " armed" : ""}`}
          disabled={!ok || busy}
          onClick={(e) => onPress(reward, e.currentTarget)}
        >
          {!ok ? "Sigue sumando" : busy ? "Canjeando" : armed ? `Confirmar ${fmtPts(reward.points)} pts` : "Canjear"}
        </button>
      </div>
    </motion.article>
  );
}

export function CanjearScreen() {
  const { rewards, card, loading, redeem } = useClub();
  const [cat, setCat] = useState(ALL);
  const [armedId, setArmedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const disarm = useRef<number | undefined>(undefined);
  const balance = card?.balance ?? 0;

  useEffect(() => () => window.clearTimeout(disarm.current), []);

  const categories = useMemo(() => [ALL, ...new Set(rewards.map((r) => r.category))], [rewards]);
  const list = rewards.filter((r) => cat === ALL || r.category === cat);
  const can = list.filter((r) => balance >= r.points);
  const later = list.filter((r) => balance < r.points).sort((a, b) => a.points - b.points);
  const featuredId = cat === ALL ? can.find((r) => r.featured)?.id : undefined;
  const canSorted = featuredId ? [...can.filter((r) => r.id === featuredId), ...can.filter((r) => r.id !== featuredId)] : can;

  async function handlePress(reward: ClubReward, el: HTMLButtonElement) {
    // Primer toque arma el botón; el segundo confirma. Evita canjes por accidente.
    if (armedId !== reward.id) {
      setArmedId(reward.id);
      window.clearTimeout(disarm.current);
      disarm.current = window.setTimeout(() => setArmedId(null), 3500);
      return;
    }
    window.clearTimeout(disarm.current);
    setArmedId(null);
    setBusyId(reward.id);
    await redeem(reward.id, el);
    setBusyId(null);
  }

  const renderGrid = (items: ClubReward[], prioritizeTop = false) => (
    <div className="rc-grid">
      {items.map((r, i) => (
        <RewardCard
          key={r.id}
          reward={r}
          balance={balance}
          featured={r.id === featuredId}
          priority={prioritizeTop && i < 4}
          armed={armedId === r.id}
          busy={busyId === r.id}
          onPress={handlePress}
        />
      ))}
    </div>
  );

  return (
    <div className="view view-canjear">
      <div className="v-head">
        <h1>Canjear</h1>
        <p>Cambia tus puntos por algo rico. El voucher se guarda en tu Wallet por 24 horas.</p>
      </div>

      <div className="bal-sticky">
        <span className="redeem-balance" role="status" aria-live="polite" aria-atomic="true">
          <Wallet aria-hidden="true" />
          <span className="redeem-balance-copy">
            <span>Puntos disponibles</span>
            <strong className="tab-nums">{loading ? "…" : fmtPts(balance)} <small>pts</small></strong>
          </span>
        </span>
      </div>

      <div className="fchips" role="group" aria-label="Filtrar recompensas">
        {categories.map((c) => (
          <button key={c} type="button" className="fchip" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {c}
            <span className="n">{c === ALL ? rewards.length : rewards.filter((r) => r.category === c).length}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rc-grid">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} height={300} />
          ))}
        </div>
      ) : (
        <div className="view" style={{ gap: 26 }}>
          {canSorted.length ? (
            <section className="rc-sec" aria-labelledby="rw-can">
              <div className="sec-head">
                <h2 id="rw-can">Ya puedes canjear</h2>
                <span className="muted-sm">
                  {canSorted.length} {canSorted.length === 1 ? "opción" : "opciones"}
                </span>
              </div>
              {renderGrid(canSorted, true)}
            </section>
          ) : null}
          {later.length ? (
            <section className="rc-sec" aria-labelledby="rw-later">
              <div className="sec-head">
                <h2 id="rw-later">Sigue sumando</h2>
                <span className="muted-sm">De la más cercana a la más lejana</span>
              </div>
              {renderGrid(later)}
            </section>
          ) : null}
          {!list.length ? (
            <div className="empty">
              <SearchX aria-hidden="true" />
              <b>No hay recompensas en esta categoría</b>
              <span>Prueba con otra o mira todas.</span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
