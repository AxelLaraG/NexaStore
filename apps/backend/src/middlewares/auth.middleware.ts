import type { AuthUsrSessionDTO } from "@NexaStore/shared";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { CATALOG_IDs } from "../config/catalogs.js";
import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import type { JwtSessionPayload } from "../modules/auth/auth.types.js";
import { getUserById } from "../modules/core/users/users.repository.js";

export async function requireAuth(
	req: Request,
	_res: Response,
	next: NextFunction,
): Promise<void> {
	const token = req.cookies?.nexa_session as string | undefined;

	if (!token) {
		throw new AppError("No autenticado. Inicia sesión para continuar.", 401);
	}

	let decoded: JwtSessionPayload;

	try {
		const payload = jwt.verify(token, env.jwtSecret) as AuthUsrSessionDTO;

		if (
			!payload ||
			typeof payload !== "object" ||
			!payload.id ||
			!payload.role
		) {
			throw new AppError("Sesión inválida o expirada.", 401);
		}

		decoded = payload as JwtSessionPayload;
	} catch (e) {
		if (e instanceof AppError) throw e;
		throw new AppError("Sesión inválida.", 401);
	}

	const dbUser = await getUserById(decoded.id);

	if (
		!dbUser?.is_active ||
		dbUser?.id_status === CATALOG_IDs.USER_STATUS.BLOQUEADO ||
		dbUser?.id_status === CATALOG_IDs.USER_STATUS.SUSPENDIDO
	) {
		throw new AppError(
			"La cuenta está suspendida o bloqueada. Contacte con el administrador.",
			403,
		);
	}

	req.user = {
		id: dbUser.id,
		id_role: dbUser.id_role,
		email: dbUser.email,
		name: dbUser.name,
		lastName: dbUser.email,
		role: dbUser.role_name,
		id_corp: decoded.id_corp ?? null,
		id_shop: decoded.id_shop ?? null,
		needs_device_binding: decoded.needs_device_binding ?? false,
	};

	next();
}

export function requireRoles(...allowedRoles: number[]) {
	return (req: Request, _res: Response, next: NextFunction): void => {
		if (!req.user) {
			throw new AppError("No autenticado. Inicia sesión para continuar.", 401);
		}

		if (!allowedRoles.includes(req.user.id_role)) {
			throw new AppError(
				"No tienes permisos para acceder a este recurso.",
				403,
			);
		}
		next();
	};
}
