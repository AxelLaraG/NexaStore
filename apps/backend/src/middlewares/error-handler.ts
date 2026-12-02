import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/app-error.js";

interface PgError {
	code: string;
	detail?: string;
}

function isPgError(err: unknown): err is PgError {
	return (
		typeof err === "object" &&
		err !== null &&
		"code" in err &&
		typeof (err as { code: unknown }).code === "string"
	);
}

export function errorHandler(
	err: unknown,
	_req: Request,
	res: Response,
	_next: NextFunction,
) {
	if (err instanceof AppError) {
		res.status(err.statusCode).json({
			ok: false,
			message: err.message,
		});
		return;
	}

	if (isPgError(err)) {
		switch (err.code) {
			case "23505":
				res.status(409).json({
					ok: false,
					message: "Registro duplicado.",
				});

				return;
			case "23503":
				res.status(400).json({
					ok: false,
					message: "Registro no encontrado.",
				});

				return;
			case "22P02":
				res.status(400).json({
					ok: false,
					message: "Formato de parámetro inválido.",
				});
				return;
			case "23502":
				res.status(400).json({
					ok: false,
					message: "Faltan campos obligatorios.",
				});
				return;
		}
	}

	console.error("Unhandled error: ", err);
	res.status(500).json({
		ok: false,
		message: "Error interno del servidor",
	});
}
