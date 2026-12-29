import { redirect } from '@sveltejs/kit';
import { admit, finishGoogleSignIn, googleConfigured, startSession } from '$lib/server/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies, url }) => {
	const refuse = (problem: string): never => {
		cookies.set('iron_problem', problem, {
			path: '/login',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60
		});
		redirect(303, '/login');
	};

	if (!googleConfigured()) refuse('Google sign-in is not set up yet.');
	if (url.searchParams.get('error')) refuse('Sign-in was canceled.');
	const profile = await finishGoogleSignIn(cookies, url);
	if (!profile) return refuse('Google sign-in did not finish. Try again.');

	const userId = await admit(profile);
	if (!userId) {
		return refuse(`${profile.email} isn't invited. Ask the admin to invite that exact address.`);
	}
	await startSession(cookies, userId);
	redirect(303, '/');
};
