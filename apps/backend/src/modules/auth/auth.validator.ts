import type { CreateUserRequestDTO, LoginRequestDTO } from "@NexaStore/shared";
import type { NextFunction, Request, Response } from "express";
import { CATALOG_IDs } from "../../config/catalogs.js";
import { AppError } from "../../errors/app-error.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

export function isValidEmail(value: unknown): value is string {
	return isNonEmptyString(value) && EMAIL_REGEX.test(value.trim());
}

export function isNonEmptyStringArray(value: unknown): value is string[] {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every((item) => isNonEmptyString(item))
	);
}

export function validateCreateUser(
	req: Request,
	_res: Response,
	next: NextFunction,
): void {
	const body = (req.body ?? {}) as Partial<CreateUserRequestDTO>;

	if (
		!body.id_role ||
		!body.name ||
		!body.password ||
		!body.email ||
		!body.lastn_1
	) {
		throw new AppError("Datos incompletos para crear al usuario.", 400);
	}

	if (
		typeof body.id_role !== "number" ||
		!Object.values(CATALOG_IDs.ROLES).includes(body.id_role)
	) {
		throw new AppError("Rol de usuario inválido.", 400);
	}

	if (
		body.id_status !== undefined &&
		(typeof body.id_status !== "number" ||
			!Object.values(CATALOG_IDs.USER_STATUS).includes(body.id_status))
	) {
		throw new AppError("Estado de usuario inválido.", 400);
	}

	if (!isValidEmail(body.email)) {
		throw new AppError("Correo electrónico inválido.", 400);
	}

	if (!isNonEmptyString(body.name) || !isNonEmptyString(body.lastn_1)) {
		throw new AppError("Nombre o apellido inválido.", 400);
	}

	if (!isNonEmptyString(body.password) || body.password.length < 8) {
		throw new AppError("La contraseña debe tener al menos 8 caracteres.", 400);
	}

	if (
		(body.id_role === CATALOG_IDs.ROLES.ADMIN ||
			body.id_role === CATALOG_IDs.ROLES.SELLER) &&
		!isNonEmptyStringArray(body.id_shops)
	) {
		throw new AppError("Datos incompletos para crear al usuario.", 400);
	}

	if (
		body.id_role === CATALOG_IDs.ROLES.ENTERPRISE &&
		!isNonEmptyString(body.id_corp)
	) {
		throw new AppError("Datos incompletos para crear al usuario.", 400);
	}
	next();
}

export function validateLogin(
	req: Request,
	_res: Response,
	next: NextFunction,
): void {
	const { email, password } = (req.body ?? {}) as Partial<LoginRequestDTO>;

	if (!isValidEmail(email)) {
		throw new AppError("Correo electrónico inválido.", 400);
	}

	if (!isNonEmptyString(password)) {
		throw new AppError("La contraseña es requerida.", 400);
	}

	next();
}
