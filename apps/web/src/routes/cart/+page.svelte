<script lang="ts">
	import { cart } from '#lib/stores/cart.svelte.ts';
	import { formatIDR } from '#lib/format.ts';
	import type { Product } from 'shared';

	let products = $state<Product[]>([]);
	let loaded = $state(false);

	$effect(() => {
		// cart page dibuka di client: fetch semua produk untuk validasi tampilan
		fetch('/api/products')
			.then((r) => r.json())
			.then((b: { items: Product[] }) => {
				products = b.items;
				loaded = true;
			})
			.catch(() => {
				loaded = true;
			});
	});

	const rows = $derived(
		cart.entries().map(({ productId, qty }) => {
			const product = products.find((p) => p.id === productId);
			return {
				productId,
				qty,
				product,
				available: product !== undefined && product.stock >= qty,
				lineTotal: product ? product.price * qty : 0
			};
		})
	);

	const subtotal = $derived(
		rows.reduce((sum, r) => (r.available ? sum + r.lineTotal : sum), 0)
	);
	const hasItems = $derived(rows.length > 0);
</script>

<svelte:head>
	<title>Cart — Maranatha</title>
</svelte:head>

<h1 class="mb-4 text-xl font-semibold">Cart</h1>

{#if !loaded}
	<p class="text-neutral-500">Memuat…</p>
{:else if !hasItems}
	<p class="text-neutral-500">
		Cart kosong. <a href="/products" class="underline">Belanja sekarang</a>.
	</p>
{:else}
	<div class="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
		{#each rows as row (row.productId)}
			<div class="flex items-center gap-4 p-4">
				<img src={row.product?.imageUrl} alt={row.product?.name ?? ''} class="h-16 w-16 rounded object-cover" />
				<div class="flex-1">
					<p class="font-medium">{row.product?.name ?? 'Produk tidak tersedia'}</p>
					{#if row.product}
						<p class="text-sm text-neutral-600">{formatIDR(row.product.price)}</p>
					{/if}
					{#if !row.available}
						<p class="text-sm text-red-600">Stok tidak cukup / produk tidak tersedia</p>
					{/if}
				</div>
				<div class="flex items-center gap-2">
					<input
						type="number"
						min="0"
						value={row.qty}
						onchange={(e) => cart.setQty(row.productId, Number(e.currentTarget.value))}
						class="w-16 rounded border border-neutral-300 px-2 py-1"
					/>
					<button
						type="button"
						onclick={() => cart.remove(row.productId)}
						class="text-sm text-red-600 hover:underline"
					>
						Hapus
					</button>
				</div>
				<p class="w-24 text-right font-medium">{formatIDR(row.lineTotal)}</p>
			</div>
		{/each}
	</div>

	<div class="mt-4 flex items-center justify-between">
		<p class="text-lg">
			Subtotal: <span class="font-semibold">{formatIDR(subtotal)}</span>
		</p>
		<a
			href="/checkout"
			class="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
		>
			Lanjut ke Checkout
		</a>
	</div>
{/if}
