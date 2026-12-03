import { browser } from '$app/env';

const STORAGE_KEY = 'cart';

type CartMap = Record<number, number>;

let items = $state<CartMap>({});

function load(): CartMap {
	if (!browser) return {};
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed !== 'object' || parsed === null) return {};
		const map: CartMap = {};
		for (const [key, value] of Object.entries(parsed)) {
			const id = Number(key);
			const qty = Number(value);
			if (Number.isInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) {
				map[id] = qty;
			}
		}
		return map;
	} catch {
		return {};
	}
}

function persist() {
	if (!browser) return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// init sekali saat module dimuat di client
items = load();

export const cart = {
	get items(): CartMap {
		return items;
	},
	get count(): number {
		return Object.values(items).reduce((sum, qty) => sum + qty, 0);
	},
	add(productId: number, qty = 1) {
		items[productId] = (items[productId] ?? 0) + qty;
		persist();
	},
	setQty(productId: number, qty: number) {
		if (qty <= 0) {
			delete items[productId];
		} else {
			items[productId] = qty;
		}
		persist();
	},
	remove(productId: number) {
		delete items[productId];
		persist();
	},
	clear() {
		items = {};
		persist();
	},
	entries(): { productId: number; qty: number }[] {
		return Object.entries(items).map(([id, qty]) => ({ productId: Number(id), qty }));
	}
};
