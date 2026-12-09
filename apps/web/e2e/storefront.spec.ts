import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => localStorage.clear());
	await page.reload();
});

test('home and product pages render product cards', async ({ page }) => {
	await expect(page.locator('a[href="/products"]').first()).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Produk Terbaru' })).toBeVisible();

	await page.goto('/products');
	await expect(page.getByRole('heading', { name: 'Semua Produk' })).toBeVisible();
	await expect(page.locator('a[href^="/products/"]').first()).toBeVisible();
});

test('cart badge and quantity survive reload', async ({ page }) => {
	await page.goto('/products');
	const firstCard = page.locator('a[href^="/products/"]').first();
	await firstCard.getByRole('link').first().click();

	await page.getByRole('button', { name: 'Tambah ke Cart' }).click();
	await expect(page.getByTestId('cart-badge')).toHaveText('1');

	await page.reload();
	await expect(page.getByTestId('cart-badge')).toHaveText('1');
	await expect.poll(async () =>
		page.evaluate(() => JSON.parse(localStorage.getItem('cart') ?? '{}'))
	).not.toEqual({});
});

test('checkout creates pending order and shows transfer instructions', async ({ page }) => {
	await page.goto('/products');
	const firstCard = page.locator('a[href^="/products/"]').first();
	await firstCard.getByRole('link').first().click();
	await page.getByRole('button', { name: 'Tambah ke Cart' }).click();
	await page.goto('/checkout');

	await page.getByLabel('Nama').fill('Pemain E2E');
	await page.getByLabel('Email').fill(`e2e-${Date.now()}@example.com`);
	await page.getByLabel('Telepon').fill('081234567890');
	await page.getByLabel('Alamat Pengiriman').fill('Jl. E2E No. 10, Bandung');
	await page.getByRole('button', { name: 'Buat Pesanan' }).click();

	await expect(page).toHaveURL(/\/order\/ORD-/);
	await expect(page.getByText('Menunggu Pembayaran')).toBeVisible();
	await expect(page.getByText(/transfer/i)).toBeVisible();
});

test('member register, login, and logout', async ({ page }) => {
	const suffix = Date.now();
	await page.goto('/register');
	await page.getByLabel('Nama').fill('Member E2E');
	await page.getByLabel('Email').fill(`member-${suffix}@example.com`);
	await page.getByLabel('Password').fill('secret123');
	await page.getByRole('button', { name: 'Daftar' }).click();

	await expect(page).toHaveURL('/');
	await expect(page.getByText('Member E2E')).toBeVisible();
	await page.getByRole('button', { name: 'Logout' }).click();
	await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();

	await page.goto('/login');
	await page.getByLabel('Email').fill(`member-${suffix}@example.com`);
	await page.getByLabel('Password').fill('secret123');
	await page.getByRole('button', { name: 'Login' }).click();
	await expect(page).toHaveURL('/');
	await expect(page.getByText('Member E2E')).toBeVisible();
});

test('admin login approves pending order', async ({ page }) => {
	await page.goto('/products');
	const firstCard = page.locator('a[href^="/products/"]').first();
	await firstCard.getByRole('link').first().click();
	await page.getByRole('button', { name: 'Tambah ke Cart' }).click();
	await page.goto('/checkout');

	await page.getByLabel('Nama').fill('Admin Test');
	await page.getByLabel('Email').fill(`admin-e2e-${Date.now()}@example.com`);
	await page.getByLabel('Telepon').fill('081234567890');
	await page.getByLabel('Alamat Pengiriman').fill('Jl. Admin E2E No. 10');
	await page.getByRole('button', { name: 'Buat Pesanan' }).click();
	await expect(page).toHaveURL(/\/order\/ORD-/);
	const orderUrl = page.url();

	await page.goto('/admin');
	await page.getByLabel('Password Admin').fill(process.env.ADMIN_PASSWORD ?? 'admin123');
	await page.getByRole('button', { name: 'Masuk' }).click();

	const approve = page.getByRole('button', { name: 'Approve' }).first();
	await expect(approve).toBeVisible();
	await approve.click();
	await expect(page.getByText('Tidak ada pesanan pending.')).toBeVisible();

	await page.goto(orderUrl);
	await expect(page.getByText('Sudah Dibayar')).toBeVisible();
});
