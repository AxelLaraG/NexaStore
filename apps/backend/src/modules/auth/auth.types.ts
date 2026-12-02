import type { AuthUsrSessionDTO } from "@NexaStore/shared";

export interface JwtSessionPayload {
	id: string;
	id_corp: string | null;
	id_shop: string | null;
	needs_device_binding: boolean;
}

export interface AuthRequestSession extends AuthUsrSessionDTO {
	id_role: number;
}
