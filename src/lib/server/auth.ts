import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Row } from '@libsql/client';
import { error, type Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { User } from '$lib/types';
import { db } from './db/client';

// Same sign-in model as Till, Fuel and Keep. The login table is called auth_sessions here because
// `sessions` already holds workouts.

const SESSION_COOKIE = 'iron_session';
const OAUTH_COOKIE = 'iron_oauth';
const SESSION_DAYS = 90;
const DAY_MS = 86_400_000;

export const googleConfigured = () =>
	Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.ADMIN_EMAIL);

/** The address that never needs an invite. Local dev gets a stand-in if none is set. */
export const adminEmail = () =>
	env.ADMIN_EMAIL?.trim().toLowerCase() || (dev ? 'admin@localhost' : undefined);

const sha256 = (text: string) => createHash('sha256').update(text).digest();
const randomToken = () => randomBytes(32).toString('base64url');
const sameText = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));
export const cleanEmail = (email: string) => email.trim().toLowerCase();

function toUser(row: Row): User {
	const email = String(row.email);
	return {
		id: String(row.id),
		email,
		name: String(row.name),
		// Read from ADMIN_EMAIL rather than stored, so there is always exactly one admin.
		isAdmin: email === adminEmail()
	};
}

/* ---------- sessions ---------- */

/** The database only holds a hash, so a leaked table can't be used to sign in. */
const hashToken = (token: string) => sha256(token).toString('hex');

function setSessionCookie(cookies: Cookies, token: string) {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: SESSION_DAYS * 24 * 60 * 60
	});
}

export async function startSession(cookies: Cookies, userId: string): Promise<void> {
	const token = randomToken();
	await db.batch(
		[
			{ sql: 'DELETE FROM auth_sessions WHERE expires_at < ?', args: [Date.now()] },
			{
				sql: 'INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
				args: [hashToken(token), userId, Date.now() + SESSION_DAYS * DAY_MS]
			}
		],
		'write'
	);
	setSessionCookie(cookies, token);
}

export async function currentUser(cookies: Cookies): Promise<User | null> {
	const token = cookies.get(SESSION_COOKIE);
	if (!token) return null;
	const { rows } = await db.execute({
		sql: `SELECT u.id, u.email, u.name, s.expires_at FROM auth_sessions s JOIN users u ON u.id = s.user_id
		      WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
		args: [hashToken(token), Date.now()]
	});
	if (!rows.length) return null;

	// Regular use keeps you signed in; extended at most about once a week.
	if (Number(rows[0].expires_at) < Date.now() + (SESSION_DAYS - 7) * DAY_MS) {
		await db.execute({
			sql: 'UPDATE auth_sessions SET expires_at = ? WHERE token_hash = ?',
			args: [Date.now() + SESSION_DAYS * DAY_MS, hashToken(token)]
		});
		setSessionCookie(cookies, token);
	}
	return toUser(rows[0]);
}

export async function endSession(cookies: Cookies): Promise<void> {
	const token = cookies.get(SESSION_COOKIE);
	if (token) {
		await db.execute({
			sql: 'DELETE FROM auth_sessions WHERE token_hash = ?',
			args: [hashToken(token)]
		});
	}
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

/* ---------- Google ---------- */

const redirectUri = (url: URL) => `${url.origin}/auth/callback`;

/** Remembers the attempt in a short-lived cookie and returns the Google address to send them to. */
export function beginGoogleSignIn(cookies: Cookies, url: URL): string {
	const state = randomToken();
	const nonce = randomToken();
	const verifier = randomToken();
	cookies.set(OAUTH_COOKIE, `${state}.${nonce}.${verifier}`, {
		path: '/auth',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: 600
	});
	const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
	google.search = new URLSearchParams({
		client_id: env.GOOGLE_CLIENT_ID!,
		redirect_uri: redirectUri(url),
		response_type: 'code',
		scope: 'openid email profile',
		state,
		nonce,
		code_challenge: sha256(verifier).toString('base64url'),
		code_challenge_method: 'S256',
		prompt: 'select_account'
	}).toString();
	return google.toString();
}

export interface GoogleProfile {
	sub: string;
	email: string;
	name: string;
}

/** Trades the code Google sent back for the person's verified identity. Null if anything is off. */
export async function finishGoogleSignIn(cookies: Cookies, url: URL): Promise<GoogleProfile | null> {
	const [state, nonce, verifier] = (cookies.get(OAUTH_COOKIE) ?? '').split('.');
	cookies.delete(OAUTH_COOKIE, { path: '/auth' });
	const code = url.searchParams.get('code');
	const returned = url.searchParams.get('state');
	if (!state || !nonce || !verifier || !code || !returned || !sameText(state, returned)) return null;

	const response = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		body: new URLSearchParams({
			client_id: env.GOOGLE_CLIENT_ID!,
			client_secret: env.GOOGLE_CLIENT_SECRET!,
			code,
			code_verifier: verifier,
			grant_type: 'authorization_code',
			redirect_uri: redirectUri(url)
		})
	});
	if (!response.ok) {
		console.error('Google token exchange failed:', response.status, await response.text());
		return null;
	}

	// The token comes straight from Google over HTTPS, so its claims can be checked without
	// verifying the signature (OpenID Connect Core 3.1.3.7).
	const { id_token } = (await response.json()) as { id_token?: string };
	const payload = id_token?.split('.')[1];
	if (!payload) return null;
	const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
	const valid =
		['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss) &&
		claims.aud === env.GOOGLE_CLIENT_ID &&
		claims.exp * 1000 > Date.now() &&
		claims.nonce === nonce &&
		claims.email_verified === true &&
		typeof claims.sub === 'string' &&
		typeof claims.email === 'string';
	if (!valid) return null;

	const email = cleanEmail(claims.email);
	return { sub: claims.sub, email, name: claims.given_name || claims.name || email.split('@')[0] };
}

/* ---------- who gets in ---------- */

export function requireAdmin(user: User): void {
	if (!user.isAdmin) error(403, 'Only the admin can open Settings.');
}

/**
 * Finds or creates the person's account. Only ADMIN_EMAIL and invited addresses get one, and once
 * created it is tied to that Google account, not to the address. Returns null if not allowed.
 */
export async function admit(profile: GoogleProfile): Promise<string | null> {
	const [known, invite] = await db.batch(
		[
			{ sql: 'SELECT id, active FROM users WHERE google_sub = ?', args: [profile.sub] },
			{ sql: 'SELECT email FROM invites WHERE email = ?', args: [profile.email] }
		],
		'read'
	);
	const allowed = invite.rows.length > 0 || profile.email === adminEmail();
	const useInvite = { sql: 'DELETE FROM invites WHERE email = ?', args: [profile.email] };

	if (known.rows.length) {
		const id = String(known.rows[0].id);
		if (known.rows[0].active) return id;
		if (!allowed) return null;
		await db.batch(
			[{ sql: 'UPDATE users SET active = 1 WHERE id = ?', args: [id] }, useInvite],
			'write'
		);
		return id;
	}
	if (!allowed) return null;

	const id = randomUUID();
	await db.batch(
		[
			{
				sql: 'INSERT INTO users (id, google_sub, email, name) VALUES (?, ?, ?, ?)',
				args: [id, profile.sub, profile.email, profile.name.slice(0, 40)]
			},
			useInvite
		],
		'write'
	);
	return id;
}
