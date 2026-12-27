import type { PageServerLoad } from './$types';
import {
	getExerciseHistory,
	getVolumeSeries,
	getWeeklySessionCounts,
	listAllExercises
} from '$lib/server/stats';

export const load: PageServerLoad = async ({ url }) => {
	const exercises = await listAllExercises();
	const requestedId = Number(url.searchParams.get('exercise'));
	const selected = exercises.find((e) => e.id === requestedId) ?? exercises[0] ?? null;

	const [volume, weeklyCounts, exerciseHistory] = await Promise.all([
		getVolumeSeries(),
		getWeeklySessionCounts(),
		selected ? getExerciseHistory(selected.id) : Promise.resolve([])
	]);

	return {
		exercises,
		selectedExerciseId: selected?.id ?? null,
		volume,
		weeklyCounts,
		exerciseHistory
	};
};
