import type { DayType } from '$lib/types';

/** localStorage key for a workout that's being logged but isn't saved yet. */
export const draftKey = (day: DayType) => `gym-draft-${day}`;
