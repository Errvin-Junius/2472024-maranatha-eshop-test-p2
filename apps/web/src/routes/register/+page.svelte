<script lang="ts">
	import { registerMember } from '#lib/api.ts';
	import { member } from '#lib/stores/member.svelte.ts';
	import { goto } from '$app/navigation';

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let error = $state('');
	let submitting = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitting = true;
		error = '';
		const result = await registerMember(name, email, password);
		submitting = false;
		if (result.ok) {
			await member.refresh();
			goto('/');
		} else if (result.error === 'EMAIL_TAKEN') {
			error = 'Email sudah terdaftar.';
		} else {
			error = 'Data belum valid (password minimal 6 karakter).';
		}
	}
</script>

<svelte:head>
	<title>Daftar — Maranatha</title>
</svelte:head>

<div class="mx-auto max-w-sm">
	<h1 class="mb-4 text-xl font-semibold">Daftar</h1>
	<form onsubmit={submit} class="space-y-3">
		<div>
			<label for="name" class="block text-sm">Nama</label>
			<input id="name" bind:value={name} required class="w-full rounded border border-neutral-300 px-3 py-2" />
		</div>
		<div>
			<label for="email" class="block text-sm">Email</label>
			<input id="email" type="email" bind:value={email} required class="w-full rounded border border-neutral-300 px-3 py-2" />
		</div>
		<div>
			<label for="password" class="block text-sm">Password (min. 6 karakter)</label>
			<input id="password" type="password" minlength="6" bind:value={password} required class="w-full rounded border border-neutral-300 px-3 py-2" />
		</div>
		{#if error}
			<p class="text-sm text-red-600">{error}</p>
		{/if}
		<button type="submit" disabled={submitting} class="w-full rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
			{submitting ? 'Memproses…' : 'Daftar'}
		</button>
	</form>
	<p class="mt-3 text-sm text-neutral-600">
		Sudah punya akun? <a href="/login" class="underline">Login</a>
	</p>
</div>
