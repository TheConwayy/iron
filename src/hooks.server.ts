import { redirect, type Handle } from '@sveltejs/kit';
import { currentUser } from '$lib/server/auth';
import { db } from '$lib/server/db/client';
import { migrate } from '$lib/server/db/migrate';

let ready: Promise<void> | undefined;

/** Upgrades the database once per server instance, retrying on the next request if it fails. */
function ensureMigrated(): Promise<void> {
	ready ??= migrate(db).catch((err) => {
		ready = undefined;
		throw err;
	});
	return ready;
}

const PUBLIC = ['/login', '/auth/google', '/auth/callback', '/auth/local'];

export const handle: Handle = async ({ event, resolve }) => {
	await ensureMigrated();

	if (!PUBLIC.includes(event.url.pathname)) {
		const user = await currentUser(event.cookies);
		if (!user) redirect(303, '/login');
		event.locals.user = user;
	}

	const response = await resolve(event);
	response.headers.set('cache-control', 'private, no-store');
	return response;
};
