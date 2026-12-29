<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let copied = $state(false);

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(location.origin);
			copied = true;
			setTimeout(() => (copied = false), 1600);
		} catch {
			// Clipboard blocked: the address bar still has the link.
		}
	}
</script>

<svelte:head>
	<title>Settings — Iron</title>
</svelte:head>

<h1>Settings</h1>

<section class="card">
	<h2>People</h2>
	<p class="muted">
		Invited people can use everything except Settings. Everyone shares the same plan and workout log.
	</p>

	<ul>
		{#each data.people as person (person.id)}
			<li>
				<div class="who">
					<div>
						{person.name}
						{#if person.isAdmin}<span class="badge admin">Admin</span>{/if}
					</div>
					<div class="muted">{person.email}</div>
				</div>
				{#if person.id !== data.user?.id}
					<form
						method="POST"
						action="?/remove"
						use:enhance={({ cancel }) => {
							if (!confirm(`Remove ${person.name}? This signs them out everywhere.`)) cancel();
						}}
					>
						<input type="hidden" name="id" value={person.id} />
						<button class="btn btn-secondary btn-small btn-quiet" aria-label="Remove {person.email}">
							Remove
						</button>
					</form>
				{/if}
			</li>
		{/each}
		{#each data.invites as email (email)}
			<li>
				<div class="who">
					<div>{email}</div>
					<div class="muted">Invited, hasn't signed in yet</div>
				</div>
				<form method="POST" action="?/uninvite" use:enhance>
					<input type="hidden" name="email" value={email} />
					<button class="btn btn-secondary btn-small btn-quiet" aria-label="Cancel invite for {email}">
						Cancel
					</button>
				</form>
			</li>
		{/each}
	</ul>

	<form method="POST" action="?/invite" use:enhance class="invite">
		<div class="field">
			<label for="email">Their Google email</label>
			<input id="email" name="email" type="email" autocomplete="off" required />
		</div>
		<button class="btn">Invite</button>
	</form>
	{#if form?.error}<p class="alert" role="alert">{form.error}</p>{/if}

	<div class="share">
		<span class="muted">Iron doesn't send email. Send them the link yourself.</span>
		<button type="button" class="btn btn-secondary btn-small" onclick={copyLink}>
			{copied ? 'Copied' : 'Copy link'}
		</button>
	</div>
</section>

<style>
	.muted {
		color: var(--color-text-muted);
		font-size: 0.85rem;
	}

	ul {
		list-style: none;
		margin: 0 0 1rem;
		padding: 0;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.6rem 0;
		border-bottom: 1px solid var(--color-border);
	}

	.who {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.admin {
		background: color-mix(in srgb, var(--color-primary) 18%, transparent);
		color: var(--color-primary);
	}

	.invite {
		display: flex;
		align-items: flex-end;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.invite .field {
		flex: 1;
		min-width: 0;
		margin-bottom: 0;
	}

	.share {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.share .btn {
		flex-shrink: 0;
	}
</style>
