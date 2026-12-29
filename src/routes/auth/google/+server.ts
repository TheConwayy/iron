import { error, redirect } from '@sveltejs/kit';
import { beginGoogleSignIn, googleConfigured } from '$lib/server/auth';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies, url }) => {
	if (!googleConfigured()) error(503, 'Google sign-in is not set up yet.');
	redirect(303, beginGoogleSignIn(cookies, url));
};
