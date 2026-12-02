import type { AuthRequestSession } from "../modules/auth/auth.types.ts";

declare global {
	namespace Express {
		interface Request {
			user?: AuthRequestSession;
		}
	}
}
