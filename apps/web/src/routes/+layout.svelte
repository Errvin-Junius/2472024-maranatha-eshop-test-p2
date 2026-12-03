<script lang="ts">
	import '../app.css';
	import { cart } from '#lib/stores/cart.svelte.ts';
	import { member } from '#lib/stores/member.svelte.ts';

	let { children } = $props();

	$effect(() => {
		void member.refresh();
	});
</script>

<div class="min-h-screen bg-white text-neutral-900">
	<header class="sticky top-0 z-10 border-b border-neutral-200 bg-white/90 backdrop-blur">
		<div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
			<a href="/" class="text-lg font-bold tracking-tight">Maranatha</a>
			<nav class="flex items-center gap-4 text-sm">
				<a href="/" class="hover:underline">Home</a>
				<a href="/products" class="hover:underline">Produk</a>
				<a href="/cart" class="hover:underline">
					Cart
					{#if cart.count > 0}
						<span data-testid="cart-badge" class="rounded-full bg-neutral-900 px-2 py-0.5 text-xs text-white">
							{cart.count}
						</span>
					{/if}
				</a>
				{#if member.checked && member.profile}
					<span class="text-neutral-700">{member.profile.name}</span>
					<button type="button" onclick={() => member.logout()} class="text-neutral-500 hover:underline">
						Logout
					</button>
				{:else if member.checked}
					<a href="/login" class="hover:underline">Login</a>
				{/if}
			</nav>
		</div>
	</header>
	<main class="mx-auto max-w-6xl px-4 py-8">
		{@render children()}
	</main>
	<footer class="border-t border-neutral-200 py-6 text-center text-xs text-neutral-500">
		© Maranatha — demo toko online
	</footer>
</div>
