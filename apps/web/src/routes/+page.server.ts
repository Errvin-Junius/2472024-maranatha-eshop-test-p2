import { loadProducts } from '#lib/api.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const products = await loadProducts();
	return { featured: products.slice(0, 4) };
};
