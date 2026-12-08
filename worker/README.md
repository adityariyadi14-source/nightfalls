# Deep Cover: pemeriksa jawaban (Cloudflare Worker)

Kalau jawaban pemain tidak ada di daftar game, game bertanya ke Worker ini. Worker menanyakan ke Claude
apakah jawabannya sah dan seberapa langka, lalu **menyimpan keputusannya**: kata yang sama untuk kasus yang sama
hanya dinilai sekali, jadi semua pemain mendapat hasil yang sama dan biayanya hemat.

API key Anthropic hanya disimpan di Worker (sebagai *secret*), tidak pernah ada di file game.

## Pasang (sekali saja, ±10 menit)

Butuh: akun Cloudflare (gratis), API key Anthropic (dari console.anthropic.com), dan Node.js di komputermu.

```bash
cd worker
npm install
npx wrangler login
npx wrangler kv namespace create VERDICTS
```

Salin `id` yang muncul ke `wrangler.toml` (ganti `PASTE_THE_KV_ID_HERE`). Lalu:

```bash
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler deploy
```

`deploy` menampilkan alamat seperti `https://nightfalls-deepcover.<namamu>.workers.dev`.
Kirim alamat itu ke Claude, nanti dipasang di game (`src/shared/config.ts`) dan dibuild ulang.

## Papan peringkat Deep Cover (baru di v96)

Setelah main Harian, game mengirim **jawaban yang diketik** (bukan skor). Worker menghitung tingginya sendiri
dari data game dan keputusan AI yang tersimpan, jadi skor tidak bisa dipalsukan. Satu entri per pemain per hari.
Datanya disimpan di KV yang sama (`VERDICTS`, kunci `lb:TANGGAL:ID`) dan hilang sendiri setelah 40 hari.

- `POST /lb/submit` — kirim jawaban Harian.
- `GET /lb?date=YYYY-MM-DD&pid=…` — peringkat hari itu (tambah `&week=1` untuk 7 hari).

Paket gratis Cloudflare KV: 100.000 baca, 1.000 tulis, dan 1.000 *list* per hari. Papan dibaca lewat cache 1 menit,
jadi cukup untuk ratusan pemain sehari. Kalau ramai sekali, naik ke Workers Paid (US$5/bulan).

## Dashboard admin (baru di v96)

Buka `nightfalls.my.id/#admin` dan masukkan kunci admin. Pasang kuncinya sebagai secret:

```bash
npx wrangler secret put ADMIN_KEY
```

Dashboard menampilkan pemakaian AI hari ini, jumlah pemain Harian, dan semua jawaban yang diterima atau ditolak AI.
Daftar yang diterima bisa disalin lalu dikirim ke Claude untuk dimasukkan ke data game, supaya kata yang sama
tidak perlu dicek AI lagi (lebih hemat).

## Pengaman biaya

- `DAILY_LIMIT`: maksimal jawaban baru yang dinilai Claude per hari (bawaan 3000). Lewat batas, game kembali ke
  daftar biasa saja sampai besok.
- `PER_MINUTE`: maksimal pengecekan per menit dari satu pemain (bawaan 20).
- `PER_DAY`: maksimal jawaban baru per hari dari satu pemain (bawaan 150), supaya satu orang tidak menghabiskan jatah harian.
- Jawaban yang sudah pernah dinilai diambil dari penyimpanan, tidak memanggil Claude lagi.
- Pasang juga batas pengeluaran bulanan di console.anthropic.com (Settings → Limits).

Model: `claude-opus-5-5` dengan effort `low`. Kalau mau lebih murah, model bisa diganti di `src/index.ts`.

## Own relay for rooms (Cloudflare TURN)

Phones on different networks (mobile data, strict routers) often cannot reach each other directly; a TURN relay
passes the traffic along. `GET /turn` hands out short-lived logins for a Cloudflare Realtime TURN key
(1,000 GB a month free). Without it, rooms fall back to the free public relays.

0. The relay has its own tiny Worker, `worker/turn/index.js` (34 lines, easy to paste): Workers & Pages → Create → Hello World, name it `nightfalls-turn`, paste it, Deploy. The keys below go on that Worker.
1. Cloudflare dashboard → **Realtime** → **TURN Server** → **Create** (any name). Copy the **Turn Token ID** and the **API Token**.
2. Worker → Settings → Variables and Secrets: add `TURN_KEY_ID` (the Turn Token ID) and the secret `TURN_KEY_API_TOKEN` (the API token).
3. Open `<worker>/turn`: it should show `iceServers`.

## Deploys

The Worker deploys itself: Cloudflare Workers Builds watches this repository (branch `main`, root directory
`worker`, deploy command `npx wrangler deploy`). Variables and secrets stay in the Cloudflare dashboard
(`keep_vars = true` in `wrangler.toml`), so a deploy never overwrites them.
