<script lang="ts">
	import { loginMember } from '#lib/api.ts';
	import { member } from '#lib/stores/member.svelte.ts';
	import { goto } from '$app/navigation';

	let email = $state('');
	let password = $state('');
	let error = $state('');
	let submitting = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitting = true;
		error = '';
		const result = await loginMember(email, password);
		submitting = false;
		if (result.ok) {
			await member.refresh();
			goto('/');
		} else {
			error = result.error === 'WRONG_CREDENTIALS' ? 'Email atau password salah.' : 'Terjadi kesalahan.';
		}
	}
</script>

<svelte:head>
	<title>Login — Maranatha</title>
</svelte:head>

<div class="mx-auto max-w-sm">
	<h1 class="mb-4 text-xl font-semibold">Login</h1>
	<form onsubmit={submit} class="space-y-3">
		<div>
			<label for="email" class="block text-sm">Email</label>
			<input id="email" type="email" bind:value={email} required class="w-full rounded border border-neutral-300 px-3 py-2" />
		</div>
		<div>
			<label for="password" class="block text-sm">Password</label>
			<input id="password" type="password" bind:value={password} required class="w-full rounded border border-neutral-300 px-3 py-2" />
		</div>
		{#if error}
			<p class="text-sm text-red-600">{error}</p>
		{/if}
		<button type="submit" disabled={submitting} class="w-full rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
			{submitting ? 'Memproses…' : 'Login'}
		</button>
	</form>
	<p class="mt-3 text-sm text-neutral-600">
		Belum punya akun? <a href="/register" class="underline">Daftar</a>
	</p>
</div>
