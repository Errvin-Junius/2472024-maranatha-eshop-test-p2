# Toko Online Sederhana — Design

Tanggal: 2026-12-02

## Intent

Toko online kecil (katalog + checkout) dengan pembayaran transfer bank manual. Pembeli membuat order berstatus `pending`; admin memverifikasi transfer dan meng-approve order secara manual. Dua aplikasi TypeScript terpisah: frontend Svelte, backend Hono.

## Goals

- Halaman publik: Home, Daftar Produk, Detail Produk, Cart, Checkout, Status Order.
- Halaman admin internal: login, daftar order (approve/cancel), CRUD produk (dengan upload gambar).
- Checkout tanpa akun (guest): nama, email, telepon, alamat.
- Akun member sederhana & opsional: daftar/login hanya dengan nama, email, password sederhana (min 6 karakter). Kalau member login saat checkout, order terkait ke member; tetap bisa checkout sebagai guest.
- Pembayaran transfer manual: instruksi bank dari env, order `pending` sampai admin approve.
- Gambar produk: seed memakai URL stok eksternal; upload produk baru lewat presigned URL ke S3.
- Semua harga rupiah, bilangan bulat (tanpa desimal).

## Non-goals

- Riwayat order per member (v1 hanya menautkan order ke member), verifikasi email, reset password.
- Payment gateway, upload bukti transfer, notifikasi email/WA.
- Manajemen kategori, diskon/kupon, ongkir per berat/daerah.
- Stok reservasi saat checkout.

## Anti-goals (kegagalan walau teknis jalan)

- Harga dihitung dari input client → total bisa dipalsukan.
- Stok jadi negatif karena dua order pending di-approve berturut-turut.
- Endpoint admin bisa diakses tanpa cookie sesi.

## Stack (keputusan)

| Bagian | Pilihan |
|---|---|
| Frontend | SvelteKit + Tailwind CSS (routing & SSR halaman publik gratis) |
| Backend | Hono, TypeScript, dijalankan lewat `Bun.serve` |
| DB | MySQL 8 + Drizzle ORM, migrasi drizzle-kit |
| Upload | S3-compatible via presigned PUT (`@aws-sdk/s3-request-presigner`); dev pakai MinIO |
| Repo | Bun workspaces (runtime + package manager + test runner): `apps/web`, `apps/api`, `packages/shared` (tipe + skema zod) |
| Test | `bun test` (API, DB nyata), Playwright (1 E2E happy path) |

## Alur utama

```mermaid
sequenceDiagram
  participant P as Pembeli
  participant W as SvelteKit
  participant A as Hono API
  participant M as MySQL
  participant Adm as Admin
  P->>W: isi cart (localStorage) + form checkout
  W->>A: POST /orders (id produk + qty saja)
  A->>M: validasi produk aktif & stok, hitung total server-side
  A-->>P: order code, status pending + instruksi transfer
  P->>P: transfer bank, menunggu
  Adm->>A: POST /admin/login (ADMIN_PASSWORD)
  Adm->>A: POST /admin/orders/:id/approve
  A->>M: transaksi: cek stok >= qty, kurangi stok, status=paid
  A-->>Adm: paid
  P->>A: GET /orders/:code → status paid
```

## Data model (MySQL)

- `products`: id, name, description, price (int unsigned), stock (int unsigned, default 0), image_url, is_active (default true), created_at.
- `orders`: id, code (unik, `ORD-` + 8 char acak), customer_name/email/phone, shipping_address, subtotal, shipping_fee, total (int unsigned), status ENUM('pending','paid','cancelled') default 'pending', created_at, paid_at nullable.
- `order_items`: id, order_id (FK cascade), product_id (FK, nullable, `ON DELETE SET NULL`), snapshot: product_name, unit_price, qty, line_total.
- `members`: id, name, email (unik), password_hash (Bun.password), created_at. `orders.member_id` FK nullable → members.

Aturan status: hanya `pending → paid` (approve) dan `pending → cancelled`; transisi lain ditolak 409.

## Aturan stok

- Checkout hanya memvalidasi `qty <= stock` (informasi), stok TIDAK dikurangi.
- Approve: dalam satu transaksi, per item `UPDATE products SET stock = stock - qty WHERE id = ? AND stock >= ?`; jika affected rows 0 → rollback, HTTP 409, status tetap `pending`.

## API (semua `/api`, JSON; error shape `{ error: string }`)

Publik:
- `GET /products` → daftar produk aktif.
- `GET /products/:id` → detail; 404 bila tak ada.
- `POST /orders` body `{customerName, customerEmail, customerPhone, shippingAddress, items:[{productId, qty}]}` → 201 `{code}`; 400 validasi/produk tak tersedia; 409 `OUT_OF_STOCK`.
- `GET /orders/:code` → order + instruksi pembayaran; 404 bila tak ada.
- Member (cookie `member_session`, token HMAC per member id): `POST /auth/register {name, email, password}` → 201; 409 `EMAIL_TAKEN`; `POST /auth/login {email, password}` → cookie + `{name}`; `POST /auth/logout`; `GET /auth/me`. Password hash `Bun.password` (argon2/bcrypt default), min 6 karakter. `POST /orders` menautkan `member_id` bila cookie member ada.

Admin (khusus yang ber-Cookie sesi):
- `POST /admin/login {password}` → cookie `HttpOnly SameSite=Lax Max-Age 8h`; 401 salah.
- `POST /admin/logout`.
- `GET /admin/orders?status=` , `GET /admin/orders/:id`.
- `POST /admin/orders/:id/approve`, `POST /admin/orders/:id/cancel`.
- `GET/POST /admin/products`, `PATCH /admin/products/:id` (edit; arsip = `isActive:false`), `DELETE` tidak ada (arsip saja).
- `POST /admin/uploads/presign {filename, contentType}` → `{uploadUrl, publicUrl}`; tolak content-type bukan `image/*`.

## Keamanan

- Satu admin: password dari `ADMIN_PASSWORD` (compare `timingSafeEqual`), token sesi = HMAC-SHA256(`ADMIN_SESSION_SECRET`, payload statis) disimpan di cookie HttpOnly. Tanpa tabel sesi.
- Frontend memanggil API lewat path `/api` (Vite proxy di dev, reverse proxy di prod) → cookie same-origin, tanpa CORS.
- Halaman admin `ssr=false`, guard client: 401 → redirect `/admin/login`.

## Halaman

- `/` hero + 4 produk unggulan. `/products` grid. `/products/[id]` detail + qty + tombol add-to-cart; 404 rapi.
- `/cart` (localStorage, badge jumlah di header). `/checkout` form + ringkasan; sukses → redirect `/order/[code]`.
- `/order/[code]` status + instruksi transfer + ringkasan item (SSR).
- `/admin/login`, `/admin/orders` (tabel + tombol approve/cancel), `/admin/products` (tabel + form create/edit + upload gambar).
- `/login`, `/register` member (opsional); header menampilkan nama member atau tombol Login.
- Seed: 8 produk + 1 member demo (`demo@maranatha.dev` / `demo1234`).

## Env

`DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `SHIPPING_FLAT_FEE` (flat, integer), `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` (opsional, MinIO), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL`, `API_INTERNAL_URL` (SSR → API), `API_PORT`.

## PII di `GET /orders/:code`

Akses hanya dengan kode order (8 char acak, tidak berurutan). Response memuat: status, item + total, instruksi transfer, dan data yang dibeli sendiri (nama, alamat) supaya halaman status bisa mengonfirmasi detail pengiriman. Email/telepon TIDAK dikembalikan di endpoint publik (tampak di admin saja).

## Keputusan yang saya ambil (dapat ditolak)

1. SvelteKit, bukan Svelte+Vite polos — routing + SSR + 404 gratis.
2. Cart di localStorage, bukan di DB — checkout memvalidasi ulang di server.
3. Stok dikurangi saat approve, bukan saat checkout.
4. Tanpa tabel admin/session — token HMAC stateless.
5. Ongkir flat dari env, satu nilai.
6. Hapus produk = arsip (`isActive:false`), karena order_items menyimpan snapshot.
7. Deploy: Docker. `docker-compose.yml` menjalankan seluruh stack: MySQL, API (Dockerfile `apps/api`, image `oven/bun`), web (Dockerfile `apps/web`, image `oven/bun`), dan MinIO hanya untuk dev. Produksi dan dev beda env saja (`DATABASE_URL`, `S3_*`); satu `docker-compose.yml` untuk dev (`docker compose up`) dan contoh override produksi di README.
8. "4 produk unggulan" = 4 produk aktif terbaru; tanpa kolom `featured`.
9. Presign: `content-length-range` maks 5 MB lewat POST policy presigned (bukan PUT polos), content-type harus `image/*` dari whitelist (`image/jpeg`,`image/png`,`image/webp`), key mengandung uuid.
10. Rate limiting login admin: tidak di v1 (password kuat dari env, endpoint tidak dipublikasikan); dicatat sebagai out-of-scope eksplisit.

## Out of scope untuk v1

Notifikasi, bukti transfer, kategori, pencarian, pagination (katalog kecil; endpoint list mengembalikan semua produk aktif), rate limiting login admin.
