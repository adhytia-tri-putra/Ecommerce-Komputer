# Ecommerce Demo

Next.js ecommerce app dengan Supabase Auth/Postgres/Realtime/Storage, Zustand cart persistence, seller dashboard, dan Midtrans Snap sandbox checkout.

## Stack

- Next.js 16 App Router
- Tailwind CSS + shadcn-style UI components
- Zustand persisted cart state
- Supabase Auth, Postgres, RLS, Realtime, Storage
- Midtrans Snap sandbox + HTTP webhook

## Environment

Copy `.env.example` ke `.env.local`, lalu isi:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

MIDTRANS_SERVER_KEY=
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false
```

`SUPABASE_SERVICE_ROLE_KEY` hanya dipakai server-side untuk webhook Midtrans setelah signature valid. Jangan expose key ini ke client.

## Run

```bash
npm install
npm run dev
```

Push migration terbaru:

```bash
supabase link --project-ref drzemxtfhfgqonyobvzl
supabase db push
```

## Core Flow

- Buyer browse produk di `/`, search produk, buka detail, tambah ke cart.
- Cart tersimpan dengan Zustand persist, jadi item tetap ada setelah reload.
- Checkout membuat order `waiting_payment`, membuat transaksi Midtrans Snap sandbox, lalu redirect ke halaman pembayaran Midtrans.
- Webhook Midtrans masuk ke `/api/midtrans/webhook`, signature diverifikasi, order diupdate, dan stok produk dikurangi satu kali secara idempotent.
- Browser buyer dan seller menerima update lewat Supabase Realtime tanpa refresh.

## Demo Script

### 1. Setup Akun dan Produk

1. Jalankan app: `npm run dev`.
2. Login/register sebagai seller.
3. Buka `/seller/dashboard`.
4. Tambah produk dengan nama, harga, stok kecil misalnya `3`, kategori, dan gambar.
5. Buka tab browser kedua di `/` sebagai buyer atau incognito.
6. Pastikan produk tampil di storefront.

### 2. Demo Cart Persist

1. Di tab buyer, klik `Tambah Keranjang`.
2. Buka `/cart`.
3. Tambah/kurangi quantity.
4. Reload browser.
5. Item tetap ada karena cart disimpan oleh Zustand persist.

### 3. Demo Midtrans Sandbox

1. Pastikan `.env.local` berisi `MIDTRANS_SERVER_KEY` sandbox.
2. Dari `/cart`, klik `Checkout`.
3. Di `/checkout`, klik `Bayar dengan Midtrans Sandbox`.
4. Buyer diarahkan ke Snap sandbox.
5. Selesaikan simulasi pembayaran memakai metode test Midtrans.
6. Setelah finish redirect, buyer kembali ke `/orders?payment=finish`.
7. Status order akan terlihat `Menunggu pembayaran` sampai webhook diterima.

Untuk webhook lokal, expose dev server dengan tunnel:

```bash
ngrok http 3000
```

Gunakan URL HTTPS ngrok sebagai origin saat checkout supaya header `X-Override-Notification` mengarah ke:

```text
https://YOUR-NGROK-DOMAIN.ngrok-free.app/api/midtrans/webhook
```

### 4. Demo Real-Time Stock dan Order Status

1. Buka `/` di browser buyer.
2. Buka `/seller/dashboard` di browser seller, tab `Pesanan Masuk`.
3. Selesaikan pembayaran di Midtrans sandbox.
4. Saat webhook diterima:
   - `/orders` buyer berubah ke `Pembayaran berhasil`.
   - `/seller/dashboard` menampilkan payment `paid`.
   - stok produk di storefront berkurang otomatis tanpa refresh.
5. Di seller dashboard, ubah status order menjadi `processing`, `shipped`, atau `completed`.
6. Buyer melihat status order ikut berubah di `/orders` tanpa refresh.

### 5. Simulasi Webhook Manual

Untuk presentasi lokal tanpa menunggu Midtrans, ambil `midtrans_order_id` dan `total_amount` dari tabel `orders`, lalu buat signature:

```bash
node -e "const crypto=require('crypto'); const order='ECOM_xxx'; const code='200'; const gross='100000.00'; const key='MIDTRANS_SERVER_KEY'; console.log(crypto.createHash('sha512').update(order+code+gross+key).digest('hex'))"
```

Kirim payload:

```bash
curl -X POST http://localhost:3000/api/midtrans/webhook \
  -H "Content-Type: application/json" \
  -d "{\"order_id\":\"ECOM_xxx\",\"status_code\":\"200\",\"gross_amount\":\"100000.00\",\"signature_key\":\"SIGNATURE_DARI_NODE\",\"transaction_status\":\"settlement\",\"transaction_id\":\"demo-transaction\",\"payment_type\":\"bank_transfer\"}"
```

Jika signature benar, order menjadi paid dan stok berkurang realtime.

## Verification

```bash
npm run lint
npm run build
```

Keduanya harus sukses sebelum demo.
