<script lang="ts">
	import type { PageServerData } from './$types';
	import ProductCard from '#lib/components/ProductCard.svelte';

	let { data }: { data: PageServerData } = $props();
</script>

<svelte:head>
	<title>Produk — Maranatha</title>
</svelte:head>

<h1 class="mb-4 text-xl font-semibold">Semua Produk</h1>
<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
	{#each data.products as product (product.id)}
		<ProductCard {product} />
	{/each}
</div>
