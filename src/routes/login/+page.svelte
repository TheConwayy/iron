<script lang="ts">
	import Brand from '$lib/components/Brand.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign in — Iron</title>
</svelte:head>

<main>
	<h1><Brand big /></h1>
	<p class="muted">You need an invite to get in.</p>
	{#if data.problem}<p class="alert" role="alert">{data.problem}</p>{/if}

	{#if data.google}
		<form method="POST" action="/auth/google">
			<button class="google">
				<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
					<path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" />
					<path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" />
					<path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z" />
					<path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" />
				</svg>
				Continue with Google
			</button>
		</form>
	{:else if data.local}
		<form method="POST" action="/auth/local">
			<div class="field">
				<label for="email">Email (local dev only; blank for the admin)</label>
				<input id="email" name="email" type="email" placeholder="admin@localhost" />
			</div>
			<button class="btn">Continue locally</button>
		</form>
	{:else}
		<p class="alert">
			Google sign-in isn't set up. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and ADMIN_EMAIL in
			Netlify, then redeploy.
		</p>
	{/if}
</main>

<style>
	main {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.75rem;
		max-width: 400px;
		margin: 0 auto;
		padding: 1.25rem;
	}

	.muted {
		color: var(--color-text-muted);
	}

	.google {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.7rem;
		width: 100%;
		min-height: 50px;
		border: 0;
		border-radius: 8px;
		background: #fff;
		color: #1f1f1f;
		font-weight: 600;
		cursor: pointer;
	}
</style>
