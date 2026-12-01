import { type DbExecutor, pool } from "../../../config/db.js";
import type { UserData } from "../../../types/db.types.js";

export interface UpdateUserParams {
	name?: string;
	lastn_1?: string;
	lastn_2?: string | null;
	phone_num?: string | null;
	prof_pic?: string | null;
	birthdate?: Date | null;
}

export interface SearchUsersParams {
	email?: string;
	search?: string;
	phone_num?: string;
	shop_id?: string;
	id_corp?: string;
	role_name?: string;
	id_status?: number;
	is_active?: boolean;
}

const BASE_USER_QUERY = `
    SELECT 
        u.id,
        u.id_role,
        u.id_status,
        u.is_active,
        u.email,
        u.name,
        u.lastn_1,
        r.role AS role_name
        FROM core.users u 
        INNER JOIN catalogs.role_cat r ON u.id_role = r.id
`;

export async function getUserById(
	id: string,
	db: DbExecutor = pool,
): Promise<UserData | null> {
	const row = await db.query<UserData>(
		`${BASE_USER_QUERY} WHERE u.id = $1`,
        [id],
	);
	return row.rows[0] ?? null;
}

export async function getUsers(
	filters: SearchUsersParams = {},
	db: DbExecutor = pool,
): Promise<UserData[]> {
	const conditions: string[] = [];
	const values: unknown[] = [];

	const addCondition = (sql: string, value: unknown) => {
		values.push(value);
		conditions.push(sql.replace("$?", `$${values.length}`));
	};

	if (filters.email !== undefined) {
		addCondition(
			"LOWER(u.email) = $?",
			filters.email.trim().toLowerCase(),
		);
	}
	if (filters.phone_num !== undefined) {
		addCondition("u.phone_num = $?", filters.phone_num.trim());
	}
	if (filters.search !== undefined && filters.search.trim() !== "") {
		values.push(`%${filters.search.trim()}%`);
		const idx = values.length;

		conditions.push(`(
            u.name ILIKE $${idx}
            OR u.lastn_1 ILIKE $${idx}
            OR COALESCE(u.lastn_2, '') ILIKE $${idx}
            OR CONCAT_WS(' ', u.name, u.lastn_1, u.lastn_2) ILIKE $${idx}
            OR u.email ILIKE $${idx}
            OR COALESCE(u.phone_num, '') ILIKE $${idx}
            )`);
	}

	if (filters.role_name !== undefined) {
		addCondition(
			"LOWER(r.role) = $?",
			filters.role_name.trim().toLowerCase(),
		);
	}

	if (filters.id_status !== undefined) {
		addCondition("u.id_status = $?", filters.id_status);
	}

	if (filters.is_active !== undefined) {
		addCondition("u.is_active = $?", filters.is_active);
	}

	if (filters.shop_id !== undefined) {
		values.push(filters.shop_id);
		const idx = values.length;
		conditions.push(`(
                EXISTS (
                    SELECT 1 FROM core.sh_sellers s 
                    WHERE s.id_usr = u.id AND s.id_shop = $${idx} AND s.is_active = TRUE
                )
                OR EXISTS (
                    SELECT 1 FROM core.sh_admins a
                    WHERE a.id_usr = u.id AND a.id_shop = $${idx} AND a.is_active = TRUE
                )
            )`);
	}

	if (filters.id_corp !== undefined) {
		values.push(filters.id_corp);
		const idx = values.length;

		conditions.push(`(
                EXISTS (
                    SELECT 1 FROM core.corps_owners co
                    WHERE co.id_usr = u.id AND co.id_corp = $${idx} AND co.is_active = TRUE
                )
                OR EXISTS (
                    SELECT 1 FROM core.sh_admins a
                    INNER JOIN core.shops sh ON sh.id = a.id_shop
                    WHERE a.id_usr = u.id AND sh.id_corp = $${idx} AND a.is_active = TRUE
                )
                OR EXISTS (
                    SELECT 1 FROM core.sh_sellers s
                    INNER JOIN core.shops sh ON sh.id = s.id_shop
                    WHERE s.id_usr = u.id AND sh.id_corp = $${idx} AND s.is_active = TRUE
                )
            )`);
	}

	const whereClause =
		conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

	const { rows } = await db.query<UserData>(
		`${BASE_USER_QUERY} ${whereClause} ORDER BY u.name ASC, u.lastn_1 ASC`,
		values,
	);

	return rows;
}

export async function updateUserStatus(
	id: string,
	status: number,
	db: DbExecutor = pool,
): Promise<boolean> {
	const res = await db.query("UPDATE core.users SET id_status = $2 WHERE id = $1", [
		id,
		status,
	]);
	return (res.rowCount ?? 0) > 0;
}

export async function updateUserActive(
	id: string,
	isActive: boolean,
	db: DbExecutor = pool,
): Promise<boolean> {
	const res = await db.query("UPDATE core.users SET is_active = $2 WHERE id = $1", [
		id,
		isActive,
	]);
	return (res.rowCount ?? 0) > 0;
}

export async function updatePassword(
	id: string,
	hashedPassword: string,
	db: DbExecutor = pool,
): Promise<boolean> {
	const res = await db.query("UPDATE core.users SET password = $2 WHERE id = $1", [
		id,
		hashedPassword,
	]);
	return (res.rowCount ?? 0) > 0;
}

export async function updateEmail(
	id: string,
	email: string,
	db: DbExecutor = pool,
): Promise<boolean> {
	const res = await db.query("UPDATE core.users SET email = $2 WHERE id = $1", [id, email.trim().toLowerCase()]);

    return (res.rowCount ?? 0) > 0;
}

export async function updateRole(
	id: string,
	roleId: number,
	db: DbExecutor = pool,
): Promise<boolean> {
	const res = await db.query("UPDATE core.users SET id_role = $2 WHERE id = $1", [
		id,
		roleId,
	]);

    return (res.rowCount ?? 0) > 0;
}

export async function updateUser(
	id: string,
	userData: UpdateUserParams,
	db: DbExecutor = pool,
): Promise<boolean> {
	const fields: string[] = [];
	const values: unknown[] = [id];

	const addField = (column: string, value: unknown) => {
		values.push(value);
		fields.push(`${column} = $${values.length}`);
	};

	if (userData.name !== undefined) addField("name", userData.name.trim());
	if (userData.lastn_1 !== undefined) addField("lastn_1", userData.lastn_1.trim());
	if (userData.lastn_2 !== undefined) addField("lastn_2", userData.lastn_2?.trim() || null);
	if (userData.phone_num !== undefined)
		addField("phone_num", userData.phone_num?.trim() || null);
	if (userData.prof_pic !== undefined) addField("prof_pic", userData.prof_pic);
	if (userData.birthdate !== undefined)
		addField("birthdate", userData.birthdate);

	if (fields.length === 0) return false;

	const res = await db.query(
		`UPDATE core.users SET ${fields.join(", ")} WHERE id = $1`,
		values,
	);
	return (res.rowCount ?? 0) > 0;
}
