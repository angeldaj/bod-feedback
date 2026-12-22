import {
  register as registerMember,
  type Member,
  type RegisterPayload,
} from "@/lib/loyalty-api";
import { markWelcomeSpinPending } from "@/components/mi-club/welcome-spin-dialog";

export type ClubRegistrationPayload = {
  name: string;
  nationality: "V" | "E";
  cedula: string; // solo dígitos
  password: string;
  username: string;
  whatsapp: string;
  referralCode?: string;
};

export type ClubRegistrationResult = {
  status: "accepted";
  welcomeReward: string;
  welcomeBonus: number;
  /** Sesión recién creada: el diálogo la adopta vía `useMember().adoptSession`. */
  session: {
    accessToken: string;
    refreshToken: string;
    member: Member;
  };
};

/**
 * Adapter boundary con `loyalty-api.register` (spec 069). Ya no es un mock:
 * crea el socio real y devuelve, además del contrato original (`welcomeReward`
 * para la pantalla de bienvenida), los tokens de la sesión recién creada.
 */
export async function submitClubRegistration(
  payload: ClubRegistrationPayload,
): Promise<ClubRegistrationResult> {
  const registerPayload: RegisterPayload = {
    name: payload.name,
    nationality: payload.nationality,
    cedula: payload.cedula,
    password: payload.password,
    username: payload.username,
    whatsapp: payload.whatsapp,
    referralCode: payload.referralCode,
  };

  const result = await registerMember(registerPayload);
  markWelcomeSpinPending(result.member.id);

  return {
    status: "accepted",
    welcomeReward: `${result.welcomeBonus} puntos de bienvenida, listos para canjear en tu primera visita`,
    welcomeBonus: result.welcomeBonus,
    session: {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      member: result.member,
    },
  };
}
