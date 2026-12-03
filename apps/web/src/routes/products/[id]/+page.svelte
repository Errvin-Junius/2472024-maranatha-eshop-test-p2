<script lang="ts">
	import { formatIDR } from '#lib/format.ts';
	import { cart } from '#lib/stores/cart.svelte.ts';
	import type { PageServerData } from './$types';

	let { data }: { data: PageServerData } = $props();

	let qty = $state(1);

	const max = $derived(Math.max(data.product.stock, 1));
	const soldOut = $derived(data.product.stock === 0);

	function addToCart() {
		cart.add(data.product.id, Math.min(qty, max));
	}
</script>

<svelte:head>
	<title>{data.product.name} — Maranatha</title>
</svelte:head>

<div class="grid grid-cols-1 gap-8 md:grid-cols-2">
	<img src={data.product.imageUrl} alt={data.product.name} class="w-full rounded-lg object-cover" />
	<div>
		<h1 class="text-2xl font-semibold">{data.product.name}</h1>
		<p class="mt-2 text-xl">{formatIDR(data.product.price)}</p>
		<p class="mt-4 text-neutral-700">{data.product.description}</p>
		<p class="mt-2 text-sm {soldOut ? 'text-red-600' : 'text-neutral-500'}">
			{soldOut ? 'Stok habis' : `Stok: ${data.product.stock}`}
		</p>

		{#if !soldOut}
			<div class="mt-6 flex items-center gap-3">
				<label for="qty" class="text-sm">Jumlah</label>
				<input
					id="qty"
					type="number"
					min="1"
					{max}
					bind:value={qty}
					class="w-20 rounded border border-neutral-300 px-2 py-1"
				/>
				<button
					type="button"
					onclick={addToCart}
					class="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
				>
					Tambah ke Cart
				</button>
			</div>
		{/if}
	</div>
</div>
