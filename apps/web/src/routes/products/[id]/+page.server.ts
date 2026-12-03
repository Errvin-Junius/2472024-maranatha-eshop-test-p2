import { error } from '@sveltejs/kit';
import { loadProduct } from '#lib/api.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const product = await loadProduct(Number(params.id));
	if (!product) error(404, 'Produk tidak ditemukan');
	return { product };
};
