<script lang="ts">
	import type { PageServerData } from './$types';
	import ProductCard from '#lib/components/ProductCard.svelte';

	let { data }: { data: PageServerData } = $props();
</script>

<svelte:head>
	<title>Maranatha — Toko Online</title>
</svelte:head>

<section class="mb-10 rounded-xl bg-neutral-900 px-8 py-14 text-white">
	<h1 class="text-3xl font-bold">Maranatha</h1>
	<p class="mt-2 max-w-md text-neutral-300">
		Produk lokal pilihan. Checkout gampang, bayar via transfer, konfirmasi cepat.
	</p>
	<a href="/products" class="mt-4 inline-block rounded bg-white px-4 py-2 text-sm font-medium text-neutral-900">
		Lihat Produk
	</a>
</section>

<section>
	<h2 class="mb-4 text-xl font-semibold">Produk Terbaru</h2>
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#each data.featured as product (product.id)}
			<ProductCard {product} />
		{/each}
	</div>
</section>
