import { error, redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { adminEmail, admit, cleanEmail, googleConfigured, startSession } from '$lib/server/auth';
import type { RequestHandler } from './$types';

/** Signs in without Google on your own machine. `dev` is false in every deployed build. */
export const POST: RequestHandler = async ({ cookies, request }) => {
	if (!dev || googleConfigured()) error(404, 'Not found');
	const typed = (await request.formData()).get('email');
	const email = cleanEmail(typeof typed === 'string' && typed ? typed : adminEmail()!);
	const userId = await admit({ sub: `local:${email}`, email, name: email.split('@')[0] });
	if (!userId) error(403, `${email} isn't invited.`);
	await startSession(cookies, userId);
	redirect(303, '/');
};
