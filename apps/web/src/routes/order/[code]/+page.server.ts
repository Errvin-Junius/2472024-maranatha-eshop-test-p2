import { error } from '@sveltejs/kit';
import { loadOrder } from '#lib/api.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const order = await loadOrder(params.code);
	if (!order) error(404, 'Pesanan tidak ditemukan');
	return { order };
};
