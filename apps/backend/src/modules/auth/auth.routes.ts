import { Router } from "express";
import { CATALOG_IDs } from "../../config/catalogs.js";
import {
	requireAuth,
	requireRoles,
} from "../../middlewares/auth.middleware.js";
import { handleCreateUser, handleLogin } from "./auth.controller.js";
import { validateCreateUser, validateLogin } from "./auth.validator.js";

export const authRouter = Router();

authRouter.post(
	"/createUser",
	requireAuth,
	requireRoles(
		CATALOG_IDs.ROLES.ADMIN,
		CATALOG_IDs.ROLES.ENTERPRISE,
		CATALOG_IDs.ROLES.SUPER,
	),
	validateCreateUser,
	handleCreateUser,
);
authRouter.post("/login", validateLogin, handleLogin);
