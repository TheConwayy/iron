import { redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { currentUser, googleConfigured } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	if (await currentUser(cookies)) redirect(303, '/');
	const problem = cookies.get('iron_problem') ?? '';
	if (problem) cookies.delete('iron_problem', { path: '/login' });
	return { problem, google: googleConfigured(), local: dev && !googleConfigured() };
};
