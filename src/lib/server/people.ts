import { db } from './db/client';
import { adminEmail } from './auth';

export type Person = { id: string; email: string; name: string; isAdmin: boolean };

export async function listPeople(): Promise<{ people: Person[]; invites: string[] }> {
	const [users, invites] = await db.batch(
		[
			'SELECT id, email, name FROM users WHERE active = 1 ORDER BY created_at',
			'SELECT email FROM invites ORDER BY created_at'
		],
		'read'
	);
	return {
		people: users.rows.map((r) => ({
			id: String(r.id),
			email: String(r.email),
			name: String(r.name),
			isAdmin: String(r.email) === adminEmail()
		})),
		invites: invites.rows.map((r) => String(r.email))
	};
}

export async function hasAccess(email: string): Promise<boolean> {
	const { rows } = await db.execute({
		sql: 'SELECT 1 FROM users WHERE email = ? AND active = 1',
		args: [email]
	});
	return rows.length > 0;
}

export async function invite(email: string) {
	await db.execute({ sql: 'INSERT OR IGNORE INTO invites (email) VALUES (?)', args: [email] });
}

export async function cancelInvite(email: string) {
	await db.execute({ sql: 'DELETE FROM invites WHERE email = ?', args: [email] });
}

/** Blocks someone and signs them out everywhere. Workouts they logged stay. */
export async function removePerson(id: string) {
	await db.batch(
		[
			{ sql: 'UPDATE users SET active = 0 WHERE id = ?', args: [id] },
			{ sql: 'DELETE FROM auth_sessions WHERE user_id = ?', args: [id] }
		],
		'write'
	);
}
