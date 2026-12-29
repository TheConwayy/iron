import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { cleanEmail, requireAdmin } from '$lib/server/auth';
import { cancelInvite, hasAccess, invite, listPeople, removePerson } from '$lib/server/people';

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.user);
	return listPeople();
};

export const actions: Actions = {
	invite: async ({ locals, request }) => {
		requireAdmin(locals.user);
		const email = cleanEmail(String((await request.formData()).get('email') ?? ''));
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			return fail(400, { error: "That doesn't look like an email address." });
		}
		if (await hasAccess(email)) return fail(400, { error: `${email} already has access.` });
		await invite(email);
	},
	uninvite: async ({ locals, request }) => {
		requireAdmin(locals.user);
		await cancelInvite(cleanEmail(String((await request.formData()).get('email') ?? '')));
	},
	remove: async ({ locals, request }) => {
		requireAdmin(locals.user);
		const id = String((await request.formData()).get('id') ?? '');
		if (id === locals.user.id) return fail(400, { error: "You can't remove yourself." });
		await removePerson(id);
	}
};
