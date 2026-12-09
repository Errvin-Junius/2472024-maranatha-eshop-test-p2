# Testing

Test API memakai `bun:test`. Ada unit test yang tidak perlu database, test
integrasi yang memakai MySQL, dan test browser Playwright untuk alur storefront.

## Test yang tersedia

| File | Yang dites | Jenis | Perlu MySQL? |
|---|---|---|---|
| `apps/api/tests/unit/order-code.test.ts` | Format kode order | Unit | Tidak |
| `apps/api/tests/unit/auth.test.ts` | Token dan password admin | Unit | Tidak |
| `apps/api/tests/unit/member-session.test.ts` | Token dan cookie member | Unit | Tidak |
| `apps/api/tests/unit/s3.test.ts` | Content type dan key upload | Unit | Tidak |
| `apps/api/tests/unit/env.test.ts` | Environment wajib dan nilai default | Unit | Tidak |
| `apps/api/tests/unit/create-order.test.ts` | Validasi input order | Unit | Tidak |
| `apps/api/tests/admin-auth.test.ts` | Login dan cookie admin | Integrasi | Ya |
| `apps/api/tests/admin-orders.test.ts` | Approve, cancel, stok, dan format tanggal | Integrasi | Ya |
| `apps/api/tests/admin-products.test.ts` | Update/arsip produk dan presign upload | Integrasi | Ya |
| `apps/api/tests/db.test.ts` | Migrasi, seed, dan schema DB | Integrasi | Ya |
| `apps/api/tests/member-auth.test.ts` | Register, login, dan logout member | Integrasi | Ya |
| `apps/api/tests/orders.test.ts` | Member/guest, retry kode, batas quantity, dan tanggal order | Integrasi | Ya |
| `apps/api/tests/products.test.ts` | Daftar dan detail produk | Integrasi | Ya |
| `apps/web/e2e/*.spec.ts` | Home, cart, checkout, auth member, dan approve admin | E2E | Ya |
| `scripts/smoke.sh` | Alur order sampai admin approve | Smoke manual | Ya |

Test integrasi memanggil route langsung lewat `app.request()`, bukan lewat
server API. `scripts/smoke.sh` berbeda: aplikasi web dan API harus sedang
berjalan.

## Menjalankan test

Pastikan Bun sudah terpasang, lalu dari root repo jalankan:

bash
bun install
docker compose up -d mysql-test


Jalankan semua unit dan integrasi dari folder API:

powershell 
cd apps/api 
bun test


Test tertentu juga bisa dijalankan sendiri:

powershell
bun test tests/unit
bun test tests/unit/order-code.test.ts
bun test tests/orders.test.ts


Web bisa diperiksa dengan:

powershell
cd apps/web
bun run check

Test Playwright berada di `apps/web/e2e/` dengan nama `*.spec.ts`. Jalankan
setelah API dan database siap:

```bash
docker compose up -d mysql-test
cd apps/api
DATABASE_URL=mysql://root:root@localhost:3308/maranatha_test bun run db:migrate
DATABASE_URL=mysql://root:root@localhost:3308/maranatha_test bun run db:seed
DATABASE_URL=mysql://root:root@localhost:3308/maranatha_test bun run dev
```

Buka terminal lain untuk menjalankan browser test:

```bash
cd apps/web
bunx playwright install chromium
bunx playwright test
```

Smoke test yang sudah ada perlu aplikasi dan database dengan seed aktif:

bash
scripts/smoke.sh http://localhost:5173

Script ini juga membutuhkan `python3`.

### Database test

`mysql-test` memakai `localhost:3308`, database `maranatha_test`, user `root`,
password `root`. Setup di `apps/api/tests/setup.ts` menjalankan migrasi dan seed.

URL database saat ini ditulis langsung di `tests/setup.ts` sebagai
`mysql://root:root@localhost:3308/maranatha_test`; `DATABASE_URL_TEST` belum
dipakai. Jangan arahkan test ke DB development di port `3306`, karena beberapa
test mengubah atau menghapus data.

Jalankan test dari `apps/api`, bukan root. Migrasi menggunakan path relatif
`./drizzle`, jadi kalau dijalankan dari root file migrasi bisa tidak ditemukan.

## Menambah test

Unit test baru masuk ke `apps/api/tests/unit/` dengan akhiran `.test.ts`.
Uji fungsi secara langsung; jangan pakai database, jaringan, atau import
`apps/api/src/index.ts` (file itu membaca environment saat aplikasi mulai).

Untuk test API, ikuti pola di `apps/api/tests/admin-auth.test.ts`:

ts
const app = buildApp({ pool, env });
const response = await app.request("/api/admin/me", {
  headers: {
    cookie: `${ADMIN_COOKIE}=${adminToken(env.adminSessionSecret)}`,
  },
});
expect(response.status).toBe(200);

Pool dan database disiapkan dengan `setupTestDb()`/`getTestPool()`, lalu
ditutup dengan `teardownTestDb()`. Panggil `resetToSeed()` bila test perlu
kondisi database awal. Untuk sesi member, gunakan `memberToken()` dan
`MEMBER_COOKIE`. Contoh lengkapnya ada di file-file test integrasi yang sudah
ada.

## Error API

Biasakan memeriksa status dan body, bukan hanya apakah request gagal. Bentuk
umumnya `{ "error": "KODE" }`.

| Kode | Status |
|---|---:|
| `VALIDATION` | 400 |
| `PRODUCT_UNAVAILABLE` | 400 |
| `INVALID_CONTENT_TYPE` | 400 |
| `UNAUTHORIZED` | 401 |
| `WRONG_PASSWORD` | 401 |
| `WRONG_CREDENTIALS` | 401 |
| `NOT_FOUND` | 404 |
| `EMAIL_TAKEN` | 409 |
| `OUT_OF_STOCK` | 409 |
| `INVALID_STATE` | 409 |
| `INTERNAL` | 500 |

`OUT_OF_STOCK` juga berisi `items`, dengan `productId` dan `available`.

## Kalau test bermasalah

- **`ER_ACCESS_DENIED_ERROR`** — pastikan `mysql-test` aktif dengan
  `docker compose ps mysql-test`. Kredensial test adalah `root:root` di port
  `3308`.
- **Migrasi tidak ditemukan** — pindah ke `apps/api`, lalu jalankan `bun test`.
- **Port 3308 bentrok** — cek `docker compose ps`. Kalau port mapping diubah,
  URL di `apps/api/tests/setup.ts` juga perlu disesuaikan.
- **Test kadang gagal** — jangan bergantung pada urutan test atau ID tetap.
  Reset DB dengan `resetToSeed()` dan gunakan data unik untuk email/kode.
- **`bun` tidak dikenali** — buka terminal baru setelah memasang Bun, lalu cek
  dengan `bun --version`.