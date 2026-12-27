import type { PageServerLoad } from './$types';
import { getDayLabels, getLastSession, getSessionDatesSince } from '$lib/server/stats';
import { nextDay } from '$lib/rotation';

export const load: PageServerLoad = async () => {
	const lastSession = await getLastSession();
	const upcoming = nextDay(lastSession?.day_type ?? null);

	// The server runs in UTC, so send a little extra and let the page count by local date.
	const since = new Date();
	since.setDate(since.getDate() - 9);

	const [recentSessionDates, dayLabels] = await Promise.all([
		getSessionDatesSince(since.toISOString().slice(0, 10)),
		getDayLabels()
	]);

	return {
		upcoming,
		upcomingLabel: dayLabels[upcoming],
		lastSession,
		recentSessionDates
	};
};
