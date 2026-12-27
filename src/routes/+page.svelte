<script lang="ts">
	import { localDaysAgo } from '$lib/dates';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const sessionsThisWeek = $derived(
		data.recentSessionDates.filter((date) => date >= localDaysAgo(7)).length
	);

	function fmtDate(iso: string) {
		return new Date(iso + 'T00:00:00').toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>Dashboard — Iron</title>
</svelte:head>

<h1>Dashboard</h1>

<div class="grid">
	<section class="card next-up">
		<span class="badge badge-{data.upcoming.toLowerCase()}">Next Up</span>
		<h2>Day {data.upcoming} — {data.upcomingLabel}</h2>
		{#if data.lastSession}
			<p class="muted">
				Last session: Day {data.lastSession.day_type} on {fmtDate(data.lastSession.performed_at)}
			</p>
		{:else}
			<p class="muted">No sessions logged yet — let's get started.</p>
		{/if}
		<a class="btn" href="/log?day={data.upcoming}">Log this workout</a>
	</section>

	<section class="card">
		<h2>This Week</h2>
		<p class="stat">{sessionsThisWeek} <span class="muted">/ 2–3 sessions (last 7 days)</span></p>
	</section>
</div>

<style>
	.grid {
		display: grid;
		gap: 1rem;
		grid-template-columns: minmax(0, 1fr);
	}

	.muted {
		color: var(--color-text-muted);
	}

	.stat .muted {
		font-family: var(--font-body);
		font-size: 1rem;
		font-weight: 500;
	}

	.stat {
		font-family: var(--font-mono);
		font-size: 2rem;
		font-weight: 700;
		margin: 0.25rem 0;
	}

	.next-up .btn {
		margin-top: 0.75rem;
	}
</style>
