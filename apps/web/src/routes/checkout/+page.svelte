<script lang="ts">
	import { cart } from '#lib/stores/cart.svelte.ts';
	import { formatIDR } from '#lib/format.ts';
	import { createOrder } from '#lib/api.ts';
	import { goto } from '$app/navigation';
	import type { Product } from 'shared';

	const SHIPPING_FEE = 15000;

	let products = $state<Product[]>([]);
	let name = $state('');
	let email = $state('');
	let phone = $state('');
	let address = $state('');
	let submitting = $state(false);
	let error = $state('');

	$effect(() => {
		fetch('/api/products')
			.then((r) => r.json())
			.then((b: { items: Product[] }) => (products = b.items))
			.catch(() => {});
	});

	const rows = $derived(
		cart.entries().map(({ productId, qty }) => {
			const product = products.find((p) => p.id === productId);
			return { productId, qty, product, available: product !== undefined && product.stock >= qty };
		})
	);
	const subtotal = $derived(rows.reduce((s, r) => (r.available && r.product ? s + r.product.price * r.qty : s), 0));
	const hasItems = $derived(rows.some((r) => r.available));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		submitting = true;
		const result = await createOrder({
			customerName: name,
			customerEmail: email,
			customerPhone: phone,
			shippingAddress: address,
			items: rows
				.filter((r) => r.available)
				.map((r) => ({ productId: r.productId, qty: r.qty }))
		});
		submitting = false;
		if (result.ok) {
			cart.clear();
			goto(`/order/${result.code}`);
		} else if (result.error === 'OUT_OF_STOCK') {
			error = 'Stok beberapa produk berubah. Periksa cart Anda.';
		} else if (result.error === 'PRODUCT_UNAVAILABLE') {
			error = 'Ada produk yang sudah tidak tersedia. Hapus dari cart.';
		} else {
			error = 'Data belum lengkap. Periksa kembali form.';
		}
	}
</script>

<svelte:head>
	<title>Checkout — Maranatha</title>
</svelte:head>

<h1 class="mb-4 text-xl font-semibold">Checkout</h1>

{#if !hasItems}
	<p class="text-neutral-500">Cart kosong. <a href="/products" class="underline">Belanja dulu</a>.</p>
{:else}
	<form onsubmit={submit} class="grid grid-cols-1 gap-8 md:grid-cols-2">
		<div class="space-y-3">
			<div>
				<label for="name" class="block text-sm">Nama</label>
				<input id="name" bind:value={name} required class="w-full rounded border border-neutral-300 px-3 py-2" />
			</div>
			<div>
				<label for="email" class="block text-sm">Email</label>
				<input id="email" type="email" bind:value={email} required class="w-full rounded border border-neutral-300 px-3 py-2" />
			</div>
			<div>
				<label for="phone" class="block text-sm">Telepon</label>
				<input id="phone" bind:value={phone} required class="w-full rounded border border-neutral-300 px-3 py-2" />
			</div>
			<div>
				<label for="address" class="block text-sm">Alamat Pengiriman</label>
				<textarea id="address" bind:value={address} rows="3" required class="w-full rounded border border-neutral-300 px-3 py-2"></textarea>
			</div>
			{#if error}
				<p class="text-sm text-red-600">{error}</p>
			{/if}
		</div>

		<div class="rounded-lg border border-neutral-200 p-4">
			<h2 class="mb-2 font-medium">Ringkasan</h2>
			<div class="divide-y divide-neutral-200">
				{#each rows as row (row.productId)}
					{#if row.available && row.product}
						<div class="flex justify-between py-2 text-sm">
							<span>{row.product.name} × {row.qty}</span>
							<span>{formatIDR(row.product.price * row.qty)}</span>
						</div>
					{/if}
				{/each}
				<div class="flex justify-between py-2 text-sm text-neutral-500">
					<span>Subtotal</span>
					<span>{formatIDR(subtotal)}</span>
				</div>
				<div class="flex justify-between py-2 text-sm text-neutral-500">
					<span>Ongkir</span>
					<span>{formatIDR(SHIPPING_FEE)}</span>
				</div>
				<div class="flex justify-between py-2 font-semibold">
					<span>Total</span>
					<span>{formatIDR(subtotal + SHIPPING_FEE)}</span>
				</div>
			</div>
			<button
				type="submit"
				disabled={submitting}
				class="mt-4 w-full rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
			>
				{submitting ? 'Memproses…' : 'Buat Pesanan'}
			</button>
			<p class="mt-2 text-xs text-neutral-500">
				Transfer manual — instruksi pembayaran muncul setelah pesanan dibuat.
			</p>
		</div>
	</form>
{/if}
