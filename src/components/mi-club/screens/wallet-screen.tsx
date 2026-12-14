"use client";

import { Info, PackageCheck } from "lucide-react";
import { useClub } from "../club-provider";
import { shortDate, voucherIcon } from "../club-visuals";
import { Skeleton, WalletPocket } from "../pieces";
import { fetchMyPickupPasses, type MemberPickupPass } from "@/lib/pan-de-jamon-api";
import { useHamBreadClub } from "../use-ham-bread-club";
import { PickupPassCard } from "../pickup-pass-card";

const NO_PASSES: MemberPickupPass[] = [];

export function WalletScreen() {
  const { loading, vouchers, activeVouchers } = useClub();
  const past = vouchers.filter((v) => v.status !== "active");
  // Spec 194: pases de retiro del pan de jamón.
  const { data: passes } = useHamBreadClub(fetchMyPickupPasses, NO_PASSES);
  const readyPasses = passes.filter((p) => p.status === "ready");
  const pickedUp = passes.filter((p) => p.status === "picked_up");

  return (
    <div className="view view-wallet">
      <div className="v-head">
        <h1>Bodega Wallet</h1>
        <p>
          {activeVouchers.length
            ? `${activeVouchers.length} ${activeVouchers.length === 1 ? "voucher listo" : "vouchers listos"} para usar en caja.`
            : "Aquí se guardan tus canjes y regalos."}
        </p>
      </div>

      {readyPasses.length > 0 && (
        <section className="view" style={{ alignContent: "start" }} aria-labelledby="wallet-passes-h">
          <div className="sec-head">
            <h2 id="wallet-passes-h">Pases de retiro</h2>
          </div>
          {readyPasses.map((pass) => (
            <PickupPassCard key={pass.orderId} pass={pass} />
          ))}
        </section>
      )}

      {loading ? <Skeleton height={380} /> : <WalletPocket vouchers={activeVouchers} />}

      <div className="view" style={{ alignContent: "start" }}>
        <p className="rule-note">
          <Info aria-hidden="true" />
          <span>En una misma visita puedes usar un descuento y todos los productos gratis que tengas. La caja los ve al escanear tu tarjeta.</span>
        </p>
        <div className="sec-head">
          <h2>Usados y vencidos</h2>
        </div>
        {past.length ? (
          <div className="list">
            {past.map((v) => {
              const Icon = voucherIcon(v);
              return (
                <div className="row" key={v.id}>
                  <span className="ic muted">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="tx">
                    <b>{v.title}</b>
                    <small>
                      {v.status === "used"
                        ? `Usado el ${shortDate(v.usedAt ?? v.expiresAt)}${v.usedAtBranch ? `, ${v.usedAtBranch}` : ""}`
                        : `Venció el ${shortDate(v.expiresAt)} sin usar`}
                    </small>
                  </span>
                  <span className="end dim">{v.status === "used" ? "Usado" : "Vencido"}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted-sm">Todavía no has usado ningún voucher.</p>
        )}
        {pickedUp.length > 0 && (
          <div className="list">
            {pickedUp.map((pass) => (
              <div className="row" key={pass.orderId}>
                <span className="ic muted">
                  <PackageCheck aria-hidden="true" />
                </span>
                <span className="tx">
                  <b>Pan de jamón {pass.code}</b>
                  <small>
                    {pass.pickedUpAt ? `Retirado el ${shortDate(pass.pickedUpAt)}` : "Retirado"} en {pass.storeName}
                  </small>
                </span>
                <span className="end dim">Retirado</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
