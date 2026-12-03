<script lang="ts">
	import { formatIDR } from '#lib/format.ts';
	import type { PageServerData } from './$types';

	let { data }: { data: PageServerData } = $props();

	const STATUS_LABEL = { pending: 'Menunggu Pembayaran', paid: 'Sudah Dibayar', cancelled: 'Dibatalkan' } as const;
	const STATUS_CLASS = {
		pending: 'bg-yellow-100 text-yellow-800',
		paid: 'bg-green-100 text-green-800',
		cancelled: 'bg-red-100 text-red-800'
	} as const;
</script>

<svelte:head>
	<title>Pesanan {data.order.code} — Maranatha</title>
</svelte:head>

<div class="mx-auto max-w-2xl">
	<div class="flex items-center justify-between">
		<h1 class="text-xl font-semibold">Pesanan {data.order.code}</h1>
		<span class="rounded px-3 py-1 text-sm font-medium {STATUS_CLASS[data.order.status]}">
			{STATUS_LABEL[data.order.status]}
		</span>
	</div>

	{#if data.order.status === 'pending'}
		<div class="mt-4 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm">
			<h2 class="font-medium">Instruksi Pembayaran</h2>
			<p class="mt-1">
				Transfer <strong>{formatIDR(data.order.total)}</strong> ke:
			</p>
			<p class="mt-1">
				{data.order.payment.bankName} — {data.order.payment.accountNumber} a.n.
				{data.order.payment.accountHolder}
			</p>
			<p class="mt-1 text-neutral-600">
				Setelah transfer, pesanan Anda dikonfirmasi oleh admin. Halaman ini bisa diperbarui.
			</p>
		</div>
	{:else if data.order.status === 'paid'}
		<div class="mt-4 rounded-lg border border-green-300 bg-green-50 p-4 text-sm">
			Pembayaran diterima{data.order.paidAt ? ` pada ${new Date(data.order.paidAt).toLocaleString('id-ID')}` : ''}. Terima kasih!
		</div>
	{/if}

	<div class="mt-6 rounded-lg border border-neutral-200 p-4">
		<h2 class="font-medium">Detail</h2>
		<p class="mt-1 text-sm text-neutral-600">{data.order.customerName} — {data.order.shippingAddress}</p>
		<div class="mt-3 divide-y divide-neutral-200 text-sm">
			{#each data.order.items as item (item.productName)}
				<div class="flex justify-between py-2">
					<span>{item.productName} × {item.qty}</span>
					<span>{formatIDR(item.lineTotal)}</span>
				</div>
			{/each}
			<div class="flex justify-between py-2 text-neutral-500">
				<span>Subtotal</span><span>{formatIDR(data.order.subtotal)}</span>
			</div>
			<div class="flex justify-between py-2 text-neutral-500">
				<span>Ongkir</span><span>{formatIDR(data.order.shippingFee)}</span>
			</div>
			<div class="flex justify-between py-2 font-semibold">
				<span>Total</span><span>{formatIDR(data.order.total)}</span>
			</div>
		</div>
	</div>
</div>
