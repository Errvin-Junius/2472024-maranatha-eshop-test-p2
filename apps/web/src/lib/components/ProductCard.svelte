<script lang="ts">
	import type { Product } from 'shared';
	import { formatIDR } from '../format';

	let { product }: { product: Product } = $props();
</script>

<a href={`/products/${product.id}`} class="group block overflow-hidden rounded-lg border border-neutral-200">
	<img src={product.imageUrl} alt={product.name} class="h-48 w-full object-cover transition group-hover:scale-105" loading="lazy" />
	<div class="p-3">
		<h3 class="font-medium">{product.name}</h3>
		<p class="mt-1 text-sm text-neutral-600">{formatIDR(product.price)}</p>
	</div>
</a>
