// Adapter de la API de Bodega Club (la-bodega-api, módulo loyalty, specs
// 069-club-loyalty y 070-club-engagement-encuesta). Espejo de
// `feedback-api.ts`: único punto de contacto con los endpoints del club desde
// la landing. Si cambia el contrato, se toca solo este archivo.
//
// El backend expone estos endpoints bajo `/loyalty/*` con sesión Bearer (no
// cookie): la landing (labodega.com) es cross-site respecto a la API, así que
// la cookie de terceros es frágil (ver 069 §"Decisiones de diseño").
//
// Los DTOs siguen los endpoints documentados en el módulo loyalty de bodega-api.

import { nationalDigits, toPhoneE164 } from "./phone-ve";
import type { ClubUsageEvent } from './club-usage';

/** Optional analytics must never block a member action. Server supplies identity/time. */
export async function recordClubUsage(accessToken: string, event: ClubUsageEvent): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/loyalty/me/usage`, {
    method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(event), signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new LoyaltyApiError('No se pudo registrar la actividad.', response.status);
}
import type { ClubEvent, PointsPoint, Purchase, Reward } from "@/components/mi-club/data";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://app.bod-service.cloud/api";

export class LoyaltyApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "LoyaltyApiError";
    this.status = status;
  }
}

export type PasswordChangeChallenge = { changeToken: string; expiresAt: string };
export class PasswordChangeRequiredError extends LoyaltyApiError {
  constructor(public readonly challenge: PasswordChangeChallenge) {
    super("Debes cambiar tu contraseña para continuar.", 403);
    this.name = "PasswordChangeRequiredError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 403 && body && typeof body === "object" && "code" in body && body.code === "PASSWORD_CHANGE_REQUIRED" && "changeToken" in body && typeof body.changeToken === "string" && "expiresAt" in body && typeof body.expiresAt === "string") {
      throw new PasswordChangeRequiredError({ changeToken: body.changeToken, expiresAt: body.expiresAt });
    }
    const message =
      body && typeof body === "object" && "message" in body
        ? String((body as { message: unknown }).message)
        : `Error ${response.status}`;
    throw new LoyaltyApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/**
 * The loyalty endpoints have existed in both direct-list and enveloped forms
 * while the backend contract is being finalized. Keep that translation here
 * so components never have to guess whether a response is an array.
 */
function readList<T>(payload: unknown, keys: string[], resource: string): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    for (const key of [...keys, "data", "items", "results"]) {
      const value = record[key];
      if (Array.isArray(value)) return value as T[];
      if (value && typeof value === "object") {
        const nested = readList<T>(value, keys, resource);
        if (nested) return nested;
      }
    }
  }
  throw new LoyaltyApiError(`Respuesta inválida al cargar ${resource}.`, 502);
}

function readObject<T>(payload: unknown, resource: string): T {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new LoyaltyApiError(`Respuesta inválida al cargar ${resource}.`, 502);
  }
  const record = payload as Record<string, unknown>;
  const data = record.data;
  if (data && typeof data === "object" && !Array.isArray(data)) return data as T;
  return payload as T;
}

function jsonInit(method: string, body?: unknown, accessToken?: string): RequestInit {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };
}

function authedGet(accessToken: string): RequestInit {
  return { headers: { Authorization: `Bearer ${accessToken}` } };
}

// ---------------------------------------------------------------------------
// Tipos de cara a la UI (ES). La traducción con los DTO del backend (EN, ver
// más abajo) vive solo en este archivo.
// ---------------------------------------------------------------------------

export type MemberTier = {
  name: string;
  minLifetimePoints: number;
  benefits: string[];
};

export type NotificationPreferences = {
  whatsapp: boolean;
  email: boolean;
  offers: boolean;
};

export type Member = {
  id: string;
  firstName: string;
  fullName: string;
  username: string | null;
  nationality: "V" | "E";
  ciDigits: string;
  cedula: string; // formateada: "V-18.402.551"
  memberNo: string;
  whatsapp: string;
  email: string;
  birthday: string | null; // YYYY-MM-DD
  homeBranchId: string | null;
  preferences: string[];
  acceptsMarketing: boolean;
  memberSince: string; // etiqueta: "Marzo 2025"
  createdAt?: string;
  tier: MemberTier | null;
  points: { balance: number; lifetime: number };
  referralCode: string;
  profileCompletionPoints: number;
  notificationPreferences: NotificationPreferences;
  /** Foto de perfil (URL pública ya redimensionada por el backend), o `null` si no subió ninguna. */
  avatarUrl: string | null;
};

export type RegisterPayload = {
  name: string;
  nationality: "V" | "E";
  cedula: string; // solo dígitos
  password: string;
  username: string;
  whatsapp: string;
  referralCode?: string;
};

export type RegisterResult = {
  accessToken: string;
  refreshToken: string;
  member: Member;
  welcomeBonus: number;
};

export type AuthTokens = { accessToken: string; refreshToken: string };

export type UpdateMemberPayload = Partial<{
  name: string;
  username: string;
  whatsapp: string;
  email: string;
  birthday: string;
  homeBranchId: string;
  preferences: string[];
  acceptsMarketing: boolean;
}>;

export type MemberProfileUpdate = { member: Member; pointsAwarded: number };
export type MemberReferralSummary = {
  code: string;
  referredMembersCount: number;
  maxReferrals?: number;
  remainingReferrals?: number;
  signupPointsEarned: number;
  redemptionPointsEarned: number;
  totalPointsEarned: number;
  signupPoints: number;
  redemptionPercent: number;
};

export type PointsMovementType =
  | "welcome_bonus"
  | "earn"
  | "redeem"
  | "adjust"
  | "expire"
  | "survey"
  | "profile_completion"
  | "referral";

export type PointsMovement = {
  id: string;
  type: PointsMovementType;
  points: number;
  occurredAt: string;
  reason: string | null;
  saleId: number | null;
};

export type Activity = {
  balance: number;
  lifetime: number;
  movements: PointsMovement[];
  purchases: Purchase[];
};

export type Redemption = {
  id: string;
  rewardId: string;
  rewardName: string;
  pointsCost: number;
  code: string;
  status: "pending" | "confirmed" | "cancelled" | "expired";
  expiresAt: string;
  confirmedAt: string | null;
};

export type MemberNotification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type MemberQr = { value: string; memberNo: string };

// ---------------------------------------------------------------------------
// DTOs asumidos del backend (EN, camelCase — ver nota de contrato arriba).
// ---------------------------------------------------------------------------

type MemberDto = {
  id: string;
  nationality: "V" | "E";
  ci: number | string;
  name: string | null;
  whatsapp: string | null;
  email: string | null;
  username: string | null;
  birthday: string | null;
  homeBranchId: string | null;
  preferences: string[];
  acceptsMarketing: boolean;
  memberNo: string;
  createdAt: string;
  tier?: MemberTier | null;
  state?: { balance: number; lifetime: number; tierName: string | null };
  points?: { balance: number; lifetime: number };
  notifyWhatsapp?: boolean;
  notifyEmail?: boolean;
  notifyOffers?: boolean;
  referralCode: string;
  profileCompletionPoints: number;
  profilePointsAwarded?: number;
  avatarUrl?: string | null;
};

type PointsEntryDto = {
  id: string;
  type: PointsMovementType;
  points: number;
  occurredAt: string;
  reason: string | null;
  saleId?: number | null;
};

type MemberPurchaseLineDto = {
  productName?: string;
  channelHint?: string;
  quantity?: number;
};

type MemberPurchaseDto = {
  id: string;
  saleId: number;
  soldAt: string;
  branchId: number | string | null;
  branchName: string | null;
  totalUsd: number | string;
  totalBs: number | string;
  paymentMethods?: string[] | null;
  lines?: MemberPurchaseLineDto[] | null;
};

type ActivityDto = {
  state?: { balance: number; lifetime: number };
  entries?: PointsEntryDto[];
  // Kept for compatibility with the pre-contract activity response.
  balance?: number;
  lifetime?: number;
  movements?: PointsEntryDto[];
  purchases: MemberPurchaseDto[];
};

type RewardDto = {
  id: string;
  name: string;
  description: string | null;
  pointsCost: number;
  category: string | null;
  imageUrl: string | null;
  active?: boolean;
  affordable?: boolean;
  missingPoints?: number;
};

type RedemptionDto = {
  id: string;
  rewardId: string;
  rewardName?: string;
  pointsCost: number;
  code: string;
  status: Redemption["status"];
  expiresAt: string;
  confirmedAt: string | null;
};

type ClubEventDto = {
  id: string;
  kind: ClubEvent["kind"];
  tag: string;
  title: string;
  whenLabel: string;
  description: string;
  official: boolean;
  active: boolean;
};

type NotificationDto = {
  id: string;
  kind: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

// ---------------------------------------------------------------------------
// Mapeo DTO (backend) → tipos de UI
// ---------------------------------------------------------------------------

function formatCedula(nationality: "V" | "E", ci: string): string {
  const grouped = ci.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${nationality}-${grouped}`;
}

function formatMemberSince(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const label = date.toLocaleDateString("es-VE", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function mapMember(dto: MemberDto): Member {
  const ciDigits = String(dto.ci);
  const fullName = dto.name ?? "";
  const points = dto.points ?? dto.state ?? { balance: 0, lifetime: 0 };
  const tier = dto.tier ?? (dto.state?.tierName ? {
    name: dto.state.tierName,
    minLifetimePoints: 0,
    benefits: [],
  } : null);
  return {
    id: dto.id,
    firstName: fullName.split(" ")[0] || "socio",
    fullName,
    username: dto.username,
    nationality: dto.nationality,
    ciDigits,
    cedula: formatCedula(dto.nationality, ciDigits),
    memberNo: dto.memberNo,
    whatsapp: dto.whatsapp ?? "",
    email: dto.email ?? "",
    birthday: dto.birthday,
    homeBranchId: dto.homeBranchId,
    preferences: dto.preferences ?? [],
    acceptsMarketing: dto.acceptsMarketing,
    memberSince: formatMemberSince(dto.createdAt),
    createdAt: dto.createdAt,
    tier,
    points,
    referralCode: dto.referralCode,
    profileCompletionPoints: dto.profileCompletionPoints,
    notificationPreferences: {
      whatsapp: dto.notifyWhatsapp ?? true,
      email: dto.notifyEmail ?? false,
      offers: dto.notifyOffers ?? true,
    },
    avatarUrl: dto.avatarUrl ?? null,
  };
}

const CHANNEL_HINT_MAP: Record<string, Purchase["channel"]> = {
  mesa: "Mesa",
  dine_in: "Mesa",
  table: "Mesa",
  para_llevar: "Para llevar",
  takeaway: "Para llevar",
  delivery: "Delivery",
  panaderia: "Panadería",
  bakery: "Panadería",
};

function purchaseChannel(lines: MemberPurchaseLineDto[] | null | undefined): Purchase["channel"] {
  const hint = lines?.[0]?.channelHint?.toLowerCase();
  if (hint && CHANNEL_HINT_MAP[hint]) return CHANNEL_HINT_MAP[hint];
  return "Mesa";
}

function purchaseSummary(lines: MemberPurchaseLineDto[] | null | undefined): string {
  const names = (Array.isArray(lines) ? lines : [])
    .map((line) => line.productName)
    .filter((name): name is string => Boolean(name));
  if (!names.length) return "Compra en La Bodega";
  return names.slice(0, 2).join(" + ");
}

function normalizePaymentMethods(methods: string[] | null | undefined): string[] {
  return (methods ?? [])
    .map((method) => {
      const normalized = method.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
      if (normalized === "credito" || normalized === "credit") return "Crédito";
      return method.trim();
    })
    .filter(Boolean);
}

function mapPurchase(dto: MemberPurchaseDto, pointsBySale: Map<number, number>): Purchase {
  const date = new Date(dto.soldAt);
  const dateLabel = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("es-VE", { day: "numeric", month: "short" });
  return {
    dateLabel,
    date: dto.soldAt,
    branch: dto.branchName ?? "La Bodega",
    channel: purchaseChannel(dto.lines),
    summary: purchaseSummary(dto.lines),
    amount: Number(dto.totalUsd) || 0,
    points: pointsBySale.get(dto.saleId) ?? 0,
    paymentMethods: normalizePaymentMethods(dto.paymentMethods),
  };
}

function mapActivity(dto: ActivityDto): Activity {
  const entries = dto.entries ?? dto.movements ?? [];
  const state = dto.state;
  const pointsBySale = new Map<number, number>();
  for (const movement of entries) {
    if (movement.saleId != null && movement.points > 0) {
      pointsBySale.set(movement.saleId, (pointsBySale.get(movement.saleId) ?? 0) + movement.points);
    }
  }
  return {
    balance: state?.balance ?? dto.balance ?? 0,
    lifetime: state?.lifetime ?? dto.lifetime ?? 0,
    movements: entries.map((m) => ({
      id: m.id,
      type: m.type,
      points: m.points,
      occurredAt: m.occurredAt,
      reason: m.reason,
      saleId: m.saleId ?? null,
    })),
    purchases: dto.purchases
      .map((p) => mapPurchase(p, pointsBySale))
      .sort((a, b) => (a.date < b.date ? 1 : -1)),
  };
}

function mapReward(dto: RewardDto, balance: number): Reward {
  return {
    id: dto.id,
    name: dto.name,
    points: dto.pointsCost,
    category: dto.category ?? "Especial",
    note: dto.description ?? "",
    image: dto.imageUrl ?? "",
    active: dto.active !== false,
    affordable: dto.affordable ?? balance >= dto.pointsCost,
  };
}

function mapRedemption(dto: RedemptionDto): Redemption {
  return {
    id: dto.id,
    rewardId: dto.rewardId,
    rewardName: dto.rewardName ?? "",
    pointsCost: dto.pointsCost,
    code: dto.code,
    status: dto.status,
    expiresAt: dto.expiresAt,
    confirmedAt: dto.confirmedAt,
  };
}

function mapEvent(dto: ClubEventDto): ClubEvent {
  return {
    kind: dto.kind,
    tag: dto.tag,
    title: dto.title,
    when: dto.whenLabel,
    description: dto.description,
    official: dto.official,
  };
}

function mapNotification(dto: NotificationDto): MemberNotification {
  return dto;
}

// ---------------------------------------------------------------------------
// Auth y registro
// ---------------------------------------------------------------------------

export async function register(payload: RegisterPayload): Promise<RegisterResult> {
  const whatsapp = toPhoneE164(nationalDigits(payload.whatsapp));
  if (!whatsapp) throw new LoyaltyApiError("Escribe un teléfono venezolano válido de 10 dígitos.", 400);
  const body = {
    name: payload.name.trim(),
    nationality: payload.nationality,
    // The API validates `ci` as an integer. Keep it as text in the form so
    // input editing is safe, then normalize it at the request boundary.
    ci: Number(payload.cedula),
    password: payload.password,
    username: payload.username,
    whatsapp,
    referralCode: payload.referralCode || undefined,
  };
  const dto = await request<{
    accessToken: string;
    refreshToken: string;
    member: MemberDto;
    welcomeBonus?: number;
  }>("/loyalty/register", jsonInit("POST", body));
  const member = mapMember(dto.member);
  return {
    accessToken: dto.accessToken,
    refreshToken: dto.refreshToken,
    member,
    welcomeBonus: dto.welcomeBonus ?? member.points.balance,
  };
}

export async function login(identifier: string, password: string): Promise<AuthTokens> {
  return request<AuthTokens>("/loyalty/auth/login", jsonInit("POST", { identifier, password }));
}

export async function refreshSession(refreshToken: string): Promise<AuthTokens> {
  return request<AuthTokens>("/loyalty/auth/refresh", jsonInit("POST", { refreshToken }));
}

export async function logout(refreshToken: string): Promise<void> {
  await request<void>("/loyalty/auth/logout", jsonInit("POST", { refreshToken }));
}

export async function requestPasswordReset(email: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/loyalty/auth/password-reset/request`, jsonInit("POST", { email }));
  // El endpoint devuelve 202 sin cuerpo, incluso para correos sin cuenta.
  if (!response.ok) {
    throw new LoyaltyApiError(
      response.status === 429
        ? "Has hecho varios intentos. Espera unos minutos y vuelve a intentar."
        : "No pudimos enviar el correo. Inténtalo de nuevo.",
      response.status,
    );
  }
}

export async function confirmPasswordReset(token: string, password: string): Promise<void> {
  await request<void>(
    "/loyalty/auth/password-reset/confirm",
    jsonInit("POST", { token, password }),
  );
}

export async function simplePasswordReset(input: {
  identifier: string;
  cedulaLast4: string;
  password: string;
}): Promise<void> {
  await request<void>(
    "/loyalty/auth/password-reset/simple",
    jsonInit("POST", input),
  );
}

export async function changeRecoveryPassword(changeToken: string, password: string): Promise<void> {
  await request<void>("/loyalty/auth/password-change", jsonInit("POST", { changeToken, password }));
}

// ---------------------------------------------------------------------------
// Perfil y actividad (requieren access token)
// ---------------------------------------------------------------------------

export async function getMe(accessToken: string): Promise<Member> {
  const dto = await request<MemberDto>("/loyalty/me", authedGet(accessToken));
  return mapMember(dto);
}

export async function updateMe(accessToken: string, patch: UpdateMemberPayload): Promise<MemberProfileUpdate> {
  const dto = await request<MemberDto>("/loyalty/me", jsonInit("PATCH", patch, accessToken));
  return { member: mapMember(dto), pointsAwarded: dto.profilePointsAwarded ?? 0 };
}

/**
 * Foto de perfil (bodega-api spec 085): `POST /loyalty/me/avatar` (multipart,
 * campo `file`, imagen cuadrada ya recortada en el navegador) sube o
 * reemplaza; `DELETE /loyalty/me/avatar` la quita. Ambos devuelven el socio
 * con `avatarUrl`.
 */
export async function uploadAvatar(accessToken: string, image: Blob): Promise<Member> {
  const body = new FormData();
  body.append("file", image, image.type === "image/webp" ? "avatar.webp" : "avatar.jpg");
  const dto = await request<MemberDto>("/loyalty/me/avatar", { method: "POST", body, headers: { Authorization: `Bearer ${accessToken}` } });
  return mapMember(readObject<MemberDto>(dto, "tu perfil"));
}

export async function removeAvatar(accessToken: string): Promise<Member> {
  const dto = await request<MemberDto>("/loyalty/me/avatar", { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } });
  return mapMember(readObject<MemberDto>(dto, "tu perfil"));
}

export async function getReferralSummary(accessToken: string): Promise<MemberReferralSummary> {
  return request<MemberReferralSummary>("/loyalty/me/referral", authedGet(accessToken));
}

export async function getActivity(accessToken: string): Promise<Activity> {
  const payload = await request<unknown>("/loyalty/me/activity", authedGet(accessToken));
  const dto = readObject<ActivityDto>(payload, "tu actividad");
  return mapActivity(dto);
}

export async function getRewards(accessToken: string): Promise<Reward[]> {
  const [payload, me] = await Promise.all([
    request<unknown>("/loyalty/me/rewards", authedGet(accessToken)),
    getMe(accessToken),
  ]);
  const dtos = readList<RewardDto>(payload, ["rewards"], "las recompensas");
  return dtos.filter((d) => d.active !== false).map((d) => mapReward(d, me.points.balance));
}

export async function requestRedemption(accessToken: string, rewardId: string): Promise<Redemption> {
  const dto = await request<RedemptionDto>(
    "/loyalty/me/redemptions",
    jsonInit("POST", { rewardId }, accessToken),
  );
  return mapRedemption(dto);
}

export async function listRedemptions(accessToken: string): Promise<Redemption[]> {
  const dtos = await request<RedemptionDto[]>("/loyalty/me/redemptions", authedGet(accessToken));
  return dtos.map(mapRedemption);
}

export async function getQr(accessToken: string): Promise<MemberQr> {
  const dto = await request<{ memberNo: string; qrValue: string }>("/loyalty/me/qr", authedGet(accessToken));
  return { memberNo: dto.memberNo, value: dto.qrValue };
}

export async function getEvents(accessToken: string): Promise<ClubEvent[]> {
  const payload = await request<unknown>("/loyalty/events", authedGet(accessToken));
  const dtos = readList<ClubEventDto>(payload, ["events"], "los eventos");
  return dtos.filter((d) => d.active).map(mapEvent);
}

export async function getNotifications(accessToken: string): Promise<MemberNotification[]> {
  const payload = await request<unknown>("/loyalty/me/notifications", authedGet(accessToken));
  const dtos = readList<NotificationDto>(payload, ["notifications"], "las notificaciones");
  return dtos.map(mapNotification);
}

export async function markNotificationRead(accessToken: string, id: string): Promise<void> {
  await request<void>(`/loyalty/me/notifications/${id}/read`, jsonInit("POST", undefined, accessToken));
}

export async function updateNotificationPreferences(
  accessToken: string,
  prefs: Partial<NotificationPreferences>,
): Promise<void> {
  await request<void>(
    "/loyalty/me/notification-preferences",
    jsonInit(
      "PATCH",
      {
        notifyWhatsapp: prefs.whatsapp,
        notifyEmail: prefs.email,
        notifyOffers: prefs.offers,
      },
      accessToken,
    ),
  );
}

export type { PointsPoint };
