# Toko Online Sederhana — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toko online demo: katalog, cart, checkout guest, pembayaran transfer manual (order `pending` → admin approve), admin CRUD produk + upload gambar ke S3.

**Architecture:** Monorepo Bun workspaces — `apps/web` (SvelteKit + Tailwind, SSR halaman publik, admin client-only), `apps/api` (Hono, testable tanpa jaringan via `buildApp(deps)`), `packages/shared` (zod schema + tipe). Browser selalu memanggil API lewat path `/api` (proxy Vite dev, reverse proxy prod) sehingga cookie sesi admin same-origin. MySQL via Drizzle. Upload via presigned POST ke S3/MinIO. Deploy: docker compose.

**Tech Stack:** TypeScript, Bun (runtime + package manager + test runner), SvelteKit, Tailwind, Hono, Drizzle ORM + MySQL 8, zod, Playwright, Docker, MinIO (dev), AWS SDK S3 presigner.

**Spec:** `docs/superpowers/specs/2026-12-02-toko-online-design.md`

## Global Constraints

- Semua kode TypeScript strict; runtime & tooling Bun (bun run/test/install), Node compatibility via Bun.
- Harga/total = integer rupiah, tanpa desimal, dihitung server-side; input order hanya `productId` + `qty`.
- Error API: status HTTP + JSON `{ error: string }`; semua input divalidasi zod dari `packages/shared`.
- Status order hanya `pending → paid` dan `pending → cancelled`; lainnya 409.
- Stok berkurang hanya saat approve, dalam 1 transaksi dengan guard `stock >= qty`.
- Tanpa slug, tanpa notifikasi, tanpa tabel featured; produk unggulan = 4 aktif terbaru.
- Cookie admin: HttpOnly, SameSite=Lax, Max-Age 8h, Secure saat `NODE_ENV=production`.
- Web memanggil `/api/...` relative (dev: Vite proxy ke `API_INTERNAL_URL`).

## Review Focus

1. Dua order pending menegang produk terakhir → approve kedua gagal 409 `OUT_OF_STOCK`, stok tidak pernah negatif. *(Test di Task 7.)*
2. Produk di cart lalu diarsipkan/diubah stoknya → checkout mengembalikan 400/409 yang jelas, bukan 500. *(Test di Task 6.)*
3. Total tidak pernah percaya client: input tanpa harga; ubah qty di localStorage tidak memengaruhi total server. *(Test di Task 6.)*
4. Endpoint admin tanpa cookie / cookie salah → 401; logout menghapus sesi. *(Test di Task 4 dan 5.)*
5. Presign menolak content-type di luar whitelist dan membatasi ukuran; key memakai uuid. *(Test di Task 8.)*

---

### Task 1: Fondasi monorepo + docker compose

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `.gitignore`, `.env.example`, `docker-compose.yml`, `apps/api/package.json`, `apps/api/tsconfig.json`, `packages/shared/package.json`, `packages/shared/src/index.ts` (kosong), `apps/api/src/index.ts` (hello world)
- Create: `apps/web/` via scaffold SvelteKit

**Interfaces:**
- Produces: workspace scripts `bun dev / build / test`; docker service `mysql` (3306) dan `mysql-test` (3307, db `maranatha_test`), `minio` (9000/9001) hanya profil dev.

- [ ] **Step 1: Buat workspace + 2 sub-app.** `packages/shared` dan `apps/api` dibuat manual (deps: `hono drizzle-orm mysql2 zod`; dev: `drizzle-kit bun-types typescript @types/node`; Hono dijalankan via `Bun.serve` — tanpa `@hono/node-server`). `apps/web` via `bunx sv create apps/web --template minimal --types ts --no-add-ons` lalu `bunx sv add tailwindcss` (opsi default). Root `package.json` private dengan `workspaces: ['apps/*','packages/*']`; semua command `bun`.
- [ ] **Step 2: docker-compose.yml.** Services `mysql` (mysql:8, port 3306, `MYSQL_ROOT_PASSWORD`, dua database dibuat via `MYSQL_DATABASE: maranatha`), `mysql-test` (mysql:8, port 3307, db `maranatha_test`), `minio` (image `minio/minio`, command `server /data --console-address :9001`, port 9000/9001) + `minio-init` (image `minio/mc`: buat bucket `maranatha`, `mc anonymous set download`).
- [ ] **Step 3: Verifikasi.** `docker compose up -d mysql mysql-test` → keduanya healthy; `docker compose ps` tidak error. `bun install && bun run --filter '*' build` sukses. `bun apps/api/src/index.ts` merespons `GET /health` → `{"ok":true}`.
- [ ] **Step 4: Commit** `feat: bun monorepo scaffold with api, web, shared and docker compose`.

### Task 2: Skema DB, migrasi, seed

**Files:**
- Create: `apps/api/src/db/schema.ts`, `apps/api/src/db/client.ts`, `apps/api/drizzle.config.ts`, `apps/api/src/seed.ts`
- Test: `apps/api/tests/db.test.ts`

**Interfaces:**
- Produces: `createDb(url: string): DrizzleDb`; tabel `products` (id, name, description, price, stock, imageUrl, isActive, createdAt), `orders` (id, code unique, customerName/Email/Phone, shippingAddress, subtotal, shippingFee, total, status enum, createdAt, paidAt nullable, memberId FK nullable → members), `orderItems` (id, orderId FK cascade, productId FK nullable `ON DELETE SET NULL`, productName, unitPrice, qty, lineTotal), `members` (id, name, email unique, passwordHash, createdAt). `bun run --filter api db:migrate`, `db:seed`.

- [ ] **Step 1: Write failing test** `apps/api/tests/db.test.ts` — `DATABASE_URL_TEST`: jalankan migrasi programatik + seed, lalu: `products` berisi 8 baris, semua `isActive=1`, `price>0`, `imageUrl` mulai `https://images.unsplash.com/`; insert kedua order dengan `code` sama → throw (unique); seed juga insert 1 member `demo@maranatha.dev` dengan password hash yang cocok `demo1234` (verify via `Bun.password.verify`). Nama produk: kaos, kemeja, tote bag, mug, topi, hoodie, stiker, gantungan kunci (harga 15rb–250rb, stok 5–50).
- [ ] **Step 2: Run** `bun test apps/api/tests/db.test.ts` → FAIL (tabel belum ada).
- [ ] **Step 3: Implement.** `schema.ts` persis Interfaces di atas (Drizzle `mysql-core`, enum `pending/paid/cancelled`); `drizzle.config.ts` baca `DATABASE_URL`; `seed.ts` idempoten (skip bila `products` tidak kosong), member password via `Bun.password.hash('demo1234')`.
- [ ] **Step 4: Run** test sama → PASS.
- [ ] **Step 5: Commit** `feat(db): schema, migrations and seed`.

### Task 3: Hono app + API produk publik

**Files:**
- Create: `apps/api/src/app.ts`, `apps/api/src/routes/products.ts`, `apps/api/src/env.ts`
- Modify: `apps/api/src/index.ts` (build server dari `buildApp`)
- Test: `apps/api/tests/products.test.ts`

**Interfaces:**
- Produces: `buildApp(deps: { db: DrizzleDb; env: Env }): Hono`; `Env = { adminPassword; adminSessionSecret; shippingFlatFee: number; bankName; bankAccountNumber; bankAccountHolder; s3Bucket; s3Region; s3Endpoint?; awsAccessKeyId; awsSecretAccessKey; s3PublicBaseUrl }`.
- `GET /api/products` → `Product[]` aktif (id, name, description, price, stock, imageUrl, isActive). `GET /api/products/:id` → satu; 404 `{error:"NOT_FOUND"}` jika tidak ada/inaktif.

- [ ] **Step 1: Write failing test** — app dari in-memory mysql2 `createPool` ke `maranatha_test` (migrasi di `beforeAll`): list hanya produk aktif; detail by id 200 dengan field sesuai tipe; id 9999 → 404; produk inaktif → 404.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** `routes/products.ts` dua handler; mappers row→`Product` dari `packages/shared` (`export const productSchema = z.object({...})`).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(api): public product endpoints`.

### Task 4: Auth admin

**Files:**
- Create: `apps/api/src/lib/auth.ts`, `apps/api/src/routes/admin-auth.ts`
- Test: `apps/api/tests/admin-auth.test.ts`

**Interfaces:**
- Produces: `ADMIN_COOKIE = 'admin_session'`; `adminToken(secret: string): string` = base64url HMAC-SHA256(secret, `'admin-session'`); `requireAdmin(env): MiddlewareHandler` (401 `{error:'UNAUTHORIZED'}` jika cookie salah/hilang); route `POST /api/admin/login {password}` → Set-Cookie + `{ok:true}`, 401 `{error:'WRONG_PASSWORD'}`; `POST /api/admin/logout` → Set-Cookie kosong; `GET /api/admin/me` (untuk guard UI).

- [ ] **Step 1: Write failing test** — password salah → 401 & tanpa Set-Cookie; benar → 200, cookie HttpOnly + SameSite=Lax; `GET /api/admin/me` tanpa cookie → 401; dengan cookie token benar → 200; logout → cookie di-clear; token HMAC dari secret berbeda → 401.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Password via `timingSafeEqual`; cookie via `hono/cookie` (`setCookie/getCookie/deleteCookie`), `secure: NODE_ENV==='production'`; `requireAdmin` compare cookie vs `adminToken(secret)`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(api): single-admin auth via env password`.

### Task 5: Auth member

**Files:**
- Create: `apps/api/src/routes/member-auth.ts`, `apps/api/src/lib/member-session.ts`
- Modify: `apps/api/src/app.ts`
- Test: `apps/api/tests/member-auth.test.ts`

**Interfaces:**
- Consumes: tabel `members` (Task 2), pola cookie sesi dari Task 4.
- Produces: `memberToken(secret: string, memberId: number): string`; cookie `member_session` (HttpOnly SameSite=Lax, 30 hari, Secure di prod). Routes: `POST /api/auth/register {name, email, password}` → 201 `{id, name}`; 409 `EMAIL_TAKEN`; 400 validasi (password min 6). `POST /api/auth/login` → 200 `{name}` + cookie; 401 `WRONG_CREDENTIALS`. `POST /api/auth/logout` → clear cookie. `GET /api/auth/me` → `{id, name}` atau 401. Auto-login setelah register (set cookie).

- [ ] **Step 1: Write failing test** — register → 201 + cookie; register email sama lagi → 409 `EMAIL_TAKEN`; password 5 char → 400; login benar → 200 + `{name}` + cookie; login password salah → 401; `me` tanpa cookie → 401; `me` dengan cookie → `{id, name}`; logout → `me` 401.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Hash `Bun.password.hash/verify`; lookup by email; HMAC token per member id (secret `ADMIN_SESSION_SECRET`).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(api): member register and login`.

### Task 6: Buat order + lookup publik

**Files:**
- Create: `apps/api/src/routes/orders.ts`, `apps/api/src/lib/order-code.ts`
- Modify: `apps/api/src/app.ts` (mount routes), `packages/shared/src/index.ts` (tambah schema)
- Test: `apps/api/tests/orders.test.ts`

**Interfaces:**
- Consumes: tabel Task 2, `Env.shippingFlatFee`, cookie `member_session` (Task 5 — bila ada, set `orders.member_id`).
- Produces (shared): `createOrderSchema` (`customerName` 1–120, `customerEmail` email, `customerPhone` 6–30, `shippingAddress` 10–500, `items` array `{productId:int>0, qty:1..99}` min 1), `orderStatusSchema` `z.enum(['pending','paid','cancelled'])`, `orderItemSchema {productName, unitPrice, qty, lineTotal}`, `orderSchema {code, status, customerName, shippingAddress, subtotal, shippingFee, total, items, createdAt, paidAt, payment:{bankName, accountNumber, accountHolder}}` (tanpa email/telepon). Route: `POST /api/orders` → 201 `{code}` `/^ORD-[A-Z0-9]{8}$/`; 400 `VALIDATION`/`PRODUCT_UNAVAILABLE`; 409 `OUT_OF_STOCK` `{error, items:[{productId, available}]}`. `GET /api/orders/:code` → 200 order; 404. `generateOrderCode(): string` random 8 char base32 uppercase.

- [ ] **Step 1: Write failing test** — seed 3 produk; POST valid → 201, code match regex, lalu `GET /orders/:code` = status `pending`, subtotal = Σ harga×qty (bukan dari client), shippingFee = env, total = subtotal+fee, snapshot item memuat nama & harga saat itu, tanpa field email/telepon; POST dengan productId tidak ada → 400 `PRODUCT_UNAVAILABLE`; qty > stok → 409 `OUT_OF_STOCK` + items; body tanpa nama → 400; produk inaktif → 400; kode order tidak dikenal → 404; POST payload dengan field `total` palsu diabaikan (zod strip).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Transaksi: select produk `WHERE id IN (…) AND is_active=1` → validasi stok → hitung total → insert order + items; kode di-generate dengan retry unik (maks 3). Lookup by code satu query join items.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(api): guest checkout creates pending order`.

### Task 7: Admin orders: list, approve, cancel

**Files:**
- Create: `apps/api/src/routes/admin-orders.ts`
- Test: `apps/api/tests/admin-orders.test.ts`

**Interfaces:**
- Consumes: `requireAdmin` (Task 4), tabel orders/orderItems.
- Produces: `GET /api/admin/orders?status=pending` → `AdminOrder[]` (orderSchema + email/telepon) urut `createdAt` desc; `GET /api/admin/orders/:id`; `POST /api/admin/orders/:id/approve` → 200 `{status:'paid'}`; 404 tidak ada; 409 `INVALID_STATE` bukan pending; 409 `OUT_OF_STOCK`. `POST /api/admin/orders/:id/cancel` → 200 `{status:'cancelled'}`; 409 jika bukan pending.

- [ ] **Step 1: Write failing test** — semua request tanpa cookie → 401 (5 endpoint). Approve order pending 2 item → 200, `status='paid'`, `paidAt` terisi, stok berkurang persis qty per produk; approve kedua kali → 409 `INVALID_STATE`, stok tidak berubah lagi; approve order kedua untuk stok yang sudah habis → 409 `OUT_OF_STOCK`, status tetap `pending`, stok tetap; cancel pending → `cancelled`; cancel paid → 409; list dengan `?status=pending` hanya memuat pending.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Transaksi approve: `SELECT ... FOR UPDATE` order → guard status → per item `UPDATE products SET stock = stock - qty WHERE id = ? AND stock >= ?` (affected rows 0 → throw) → `UPDATE orders SET status='paid', paid_at=NOW()`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(api): manual payment approve and cancel`.

### Task 8: Admin produk + presign upload

**Files:**
- Create: `apps/api/src/lib/s3.ts`, `apps/api/src/routes/admin-products.ts`
- Modify: `apps/api/src/app.ts`
- Test: `apps/api/tests/admin-products.test.ts`, `apps/api/tests/s3.test.ts`

**Interfaces:**
- Produces: `UploadPresigner { createPresignedPost(input: { filename: string; contentType: string }): Promise<{ uploadUrl: string; fields: Record<string,string>; publicUrl: string }> }` — impl S3 (`@aws-sdk/client-s3` + `s3-request-presigner`, `forcePathStyle` bila `S3_ENDPOINT` ada, key `products/${uuid}-${filename sanitized}`, POST policy `content-length-range 1..5_242_880`, conditions whitelist content-type). Routes (semua di belakang `requireAdmin`): `GET /api/admin/products` (semua termasuk inaktif); `POST /api/admin/products` body `adminProductInputSchema {name, description, price>=0, stock>=0, imageUrl:url, isActive default true}` → 201; slug tidak ada; nama duplikat diperbolehkan; `PATCH /api/admin/products/:id` partial → 200; 404 id tidak ada.

- [ ] **Step 1: Write failing test** `admin-products.test.ts` — semua endpoint 401 tanpa cookie; create → 201 + muncul di list admin; create tanpa nama → 400; patch harga/stok/isActive; patch id 999 → 404; produk `isActive:false` hilang dari `GET /api/products` tapi masih di list admin.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** routes + mapper.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Write failing test** `s3.test.ts` dengan fake creds (unit): `createPresignedPost` menolak `contentType: 'text/html'` → throw; `image/png` → return `uploadUrl` memuat host S3/MinIO, `publicUrl` = `s3PublicBaseUrl + key`, `fields` memuat policy yang berisi `content-length-range`; key selalu berawalan `products/` dan mengandung karakter acak.
- [ ] **Step 6: Run** → FAIL lalu implement `s3.ts` → PASS.
- [ ] **Step 7: Commit** `feat(api): admin product crud and s3 presigned uploads`.

### Task 9: Web fondasi + Home

**Files:**
- Create: `apps/web/src/lib/api.ts`, `apps/web/src/lib/format.ts`, `apps/web/src/lib/components/ProductCard.svelte`
- Modify: `apps/web/src/routes/+layout.svelte` (header nav + badge cart + Tailwind), `apps/web/src/routes/+page.svelte`, `apps/web/vite.config.ts`, `apps/web/.env.example`
- Test: `apps/web/tests/` di Task 15 (E2E); check di sini: `svelte-check` + build

**Interfaces:**
- Consumes: `GET /api/products`.
- Produces: `apiUrl` internal (SSR: `$env/dynamic/private` `API_INTERNAL_URL`, default `http://localhost:8787`); client fetch via path `/api` (Vite `server.proxy` `/api` → `http://localhost:8787`). `formatIDR(n: number): string` pakai `Intl.NumberFormat('id-ID', {style:'currency', currency:'IDR', maximumFractionDigits:0})`. `loadProducts(): Promise<Product[]>`, `loadProduct(id): Promise<Product | null>`.

- [ ] **Step 1: Implement.** Layout: header (logo "Maranatha", nav Home/Products/Cart, badge jumlah item dari store Task 11 — placeholder 0 dulu). Home: hero + grid 4 produk aktif terbaru (`+page.server.ts` `loadProducts().slice(0,4)`), `ProductCard` (gambar `<img>`, nama, harga `formatIDR`, link detail).
- [ ] **Step 2: Verify.** `bun run --filter web check && bun run --filter web build` sukses; `bun run --filter api db:migrate && bun run --filter api db:seed`, jalankan api + web dev → `curl localhost:5173` memuat nama produk seed.
- [ ] **Step 3: Commit** `feat(web): layout, home page and product card`.

### Task 10: Halaman daftar + detail produk

**Files:**
- Create: `apps/web/src/routes/products/+page.server.ts`, `apps/web/src/routes/products/+page.svelte`, `apps/web/src/routes/products/[id]/+page.server.ts`, `apps/web/src/routes/products/[id]/+page.svelte`
- Modify: `apps/web/src/lib/components/ProductCard.svelte` (link ke `/products/[id]`)

**Interfaces:**
- Consumes: `loadProducts`, `loadProduct`, `formatIDR`.

- [ ] **Step 1: Implement.** `/products`: grid semua aktif. `/products/[id]`: gambar, nama, deskripsi, harga, stok ("habis" bila 0, disable tombol), input qty 1..stock, tombol "Tambah ke Cart" (panggil store Task 11 — tulis kontrak store dulu: `addToCart(productId: number, qty: number): void`). id tidak valid → 404 page (`+error.svelte` global).
- [ ] **Step 2: Verify.** `check` + build; `curl localhost:5173/products` berisi semua nama; `/products/999` → 404.
- [ ] **Step 3: Commit** `feat(web): product list and detail pages`.

### Task 11: Cart store + halaman cart

**Files:**
- Create: `apps/web/src/lib/stores/cart.ts`, `apps/web/src/routes/cart/+page.svelte`
- Modify: header (badge membaca store), `products/[id]` (pakai store asli)

**Interfaces:**
- Produces: store Svelte writable `{ [productId: number]: qty }`, persist `localStorage` key `cart`; API: `addToCart(productId, qty)`, `setQty(productId, qty)`, `removeFromCart(productId)`, `clearCart()`, `cartCount`, `cartEntries`. Guard `localStorage` saat SSR (`browser` check).

- [ ] **Step 1: Implement.** `/cart`: fetch produk by ids (`loadProducts` + filter — katalog kecil), tampilkan qty editor (ubah/hapus), subtotal per item dan total; tombol "Lanjut ke Checkout". Produk inaktif/habis di cart ditandai "tidak tersedia" dan tidak ikut subtotal.
- [ ] **Step 2: Verify.** `check` + build; di browser dev: tambah → badge header bertambah, refresh → cart persist.
- [ ] **Step 3: Commit** `feat(web): cart store and cart page`.

### Task 12: Checkout + halaman status order

**Files:**
- Create: `apps/web/src/routes/checkout/+page.svelte`, `apps/web/src/routes/order/[code]/+page.server.ts`, `apps/web/src/routes/order/[code]/+page.svelte`
- Modify: `apps/web/src/lib/api.ts` (`createOrder(input): Promise<{code:string}>`, `getOrder(code)`)
- Test: E2E di Task 15; di sini check + build

**Interfaces:**
- Consumes: `POST /api/orders`, `GET /api/orders/:code`, store cart.

- [ ] **Step 1: Implement.** `/checkout` (client-side): form nama, email, telepon, alamat + ringkasan cart + total (termasuk ongkir flat dari konstanta env web `PUBLIC_SHIPPING_FLAT_FEE` — hanya display; total final dari server). Submit → `createOrder` hanya `{productId, qty}`; sukses → `clearCart()` + `goto('/order/'+code)`; 409 `OUT_OF_STOCK` → pesan per item; 400 → pesan umum. `/order/[code]` (SSR): badge status (kuning `pending`, hijau `paid`, merah `cancelled`), instruksi transfer (dari response `payment`), ringkasan item + total, nama + alamat.
- [ ] **Step 2: Verify.** `check` + build; manual di browser: checkout 1 produk → redirect, halaman order menampilkan instruksi & status pending.
- [ ] **Step 3: Commit** `feat(web): checkout flow and order status page`.

### Task 13: UI member auth

**Files:**
- Create: `apps/web/src/routes/login/+page.svelte`, `apps/web/src/routes/register/+page.svelte`
- Modify: `apps/web/src/routes/+layout.svelte` (header menampilkan nama member dari `GET /api/auth/me` atau link Login), `apps/web/src/lib/api.ts` (`register`, `loginMember`, `logoutMember`, `getMe`)

**Interfaces:**
- Consumes: `/api/auth/*` (Task 5).

- [ ] **Step 1: Implement.** `/register`: nama, email, password (min 6) → auto-login → redirect home. `/login`: email + password → redirect home; 401 → pesan. Header: nama member + "Logout" bila ada cookie, link Login/Register bila tidak.
- [ ] **Step 2: Verify.** `check` + build; manual: register → header menampilkan nama; logout → kembali link login.
- [ ] **Step 3: Commit** `feat(web): member login and register pages`.

### Task 14: UI admin

**Files:**
- Create: `apps/web/src/routes/admin/+layout.ts` (`ssr=false`), `apps/web/src/routes/admin/login/+page.svelte`, `apps/web/src/routes/admin/+page.svelte` (orders), `apps/web/src/routes/admin/products/+page.svelte`
- Modify: `apps/web/src/lib/api.ts` (admin fetch dengan `credentials:'same-origin'`)

**Interfaces:**
- Consumes: semua endpoint `/api/admin/*`.

- [ ] **Step 1: Implement.** Layout admin: cek `GET /api/admin/me` → 401 redirect `/admin/login`. Login: field password → `POST /api/admin/login`. Orders: tabel (code, tanggal, nama, total, status) filter status, tombol Approve/Cancel (disabled bila bukan pending), konfirmasi sebelum approve, tampilkan error 409 (`OUT_OF_STOCK`/`INVALID_STATE`) sebagai toast/alert. Products: tabel (nama, harga, stok, status aktif, gambar thumb) + form create/edit (nama, deskripsi, harga, stok, aktif) + upload gambar: pilih file → `POST /api/admin/uploads/presign` → `fetch(uploadUrl, {method:'POST', body: FormData(fields + file)})` → `imageUrl = publicUrl` → submit form. Toggle arsip (`isActive:false`).
- [ ] **Step 2: Verify.** `check` + build; manual di browser: login salah → pesan; login benar → orders kosong; setelah checkout manual dari Task 12, order muncul pending → approve → status berubah; create produk dengan upload → file ada di MinIO (`http://localhost:9000/maranatha/products/...`) dan produk tampil di storefront.
- [ ] **Step 3: Commit** `feat(web): admin login, order approval and product management`.

### Task 15: Docker deploy + E2E + README

**Files:**
- Create: `apps/api/Dockerfile`, `apps/web/Dockerfile`, `apps/web/e2e/checkout.spec.ts`, `apps/web/playwright.config.ts`, `README.md`
- Modify: `docker-compose.yml` (services `api`, `web` + migrasi saat start), `.env.example` lengkap

**Interfaces:**
- Consumes: seluruh aplikasi.

- [ ] **Step 1: Dockerfiles.** Keduanya multi-stage `oven/bun:1` (build) → runtime `oven/bun:1-slim`, `bun install --production` untuk prod deps. `apps/api` CMD `bun run src/index.ts` + entrypoint menjalankan `bun run drizzle-kit migrate` lalu seed idempoten sebelum start. `apps/web` CMD `bun run build/index.js` (`ORIGIN=http://localhost:5173`, `PORT=5173`). Compose: `api` (env DATABASE_URL ke service mysql, S3 ke MinIO), `web` (`API_INTERNAL_URL=http://api:8787`), depends_on mysql healthy; MinIO di profile `dev`.
- [ ] **Step 2: Write E2E Playwright** `checkout.spec.ts` — API start dengan `maranatha_test` ter-migrasi+seed; alur: buka `/products` → detail produk pertama → add to cart → `/cart` qty 1 → `/checkout` isi form → submit → di `/order/CODE` lihat "Menunggu Pembayaran" + instruksi bank; login member `/login` (`demo@maranatha.dev` / `demo1234`) → header menampilkan nama → logout; login admin `/admin/login` (`ADMIN_PASSWORD` test) → approve order teratas → kembali ke `/order/CODE` → "Sudah Dibayar".
- [ ] **Step 3: Run E2E.** `bun run --filter web test:e2e` → PASS.
- [ ] **Step 4: README.** Setup dev (compose, env, migrate, seed, run), alur demo checkout→approve, catat credential demo, deploy produksi: build image + compose override (MySQL eksternal/S3 asli + env), variabel env yang wajib diganti.
- [ ] **Step 5: Verify.** `docker compose up -d --build` → `curl localhost:5173` 200, `curl localhost:8787/api/products` 200 JSON produk.
- [ ] **Step 6: Commit** `feat: docker deployment, e2e happy path and readme`.

---

## Self-review

- Spec coverage: semua bagian spec dipetakan — katalog (T3), auth admin (T4), auth member (T5), order+approve (T6, T7), upload+CRUD (T8), halaman publik (T9–T12), UI member auth (T13), admin UI (T14), docker deploy (T1, T15). Review Focus 1–5 masing-masing punya test (T7, T6, T6, T4+T5, T8).
- Tipe konsisten: `Env`, `buildApp(deps)`, `UploadPresigner`, `createOrderSchema` dipakai dengan nama yang sama di semua task; tanpa slug di seluruh contract.
- Tidak ada stub: semua task berakhir pada perilaku teramati; E2E Task 15 membuktikan alur end-to-end.
