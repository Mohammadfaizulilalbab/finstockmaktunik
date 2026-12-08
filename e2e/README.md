# FinStocks E2E (Cypress)

Automated testing Modul 5 PKPL untuk role Karyawan: Login, Kasir, dan Riwayat Transaksi.

## Persiapan

1. MySQL, backend (`http://localhost:5001`), dan frontend (`http://localhost:5173`) sudah berjalan.
2. `npm install` di folder ini.
3. Salin `cypress.env.example.json` menjadi `cypress.env.json`, lalu isi password akun uji. File ini tidak di-commit.

## Menjalankan

```bash
npx cypress run --browser chrome   # headless, hasil video & screenshot di cypress/videos dan cypress/screenshots
npx cypress open --e2e --browser chrome   # mode interaktif
```

## Isi suite

| Spec | Test Condition |
|---|---|
| `TC-LOGIN-001.cy.js` | TCond-001, 003, 004 |
| `TC-KASIR-001.cy.js` | TCond-019, 020, 022, 023, 024 |
| `TC-RIWAYAT-001.cy.js` | TCond-026, 027, 028 |

`TC-RIWAYAT-001` test #6 sengaja gagal sebagai bukti defect DEF-01: halaman Riwayat crash ("Maximum update depth exceeded") saat kolom pencarian diketik sangat cepat.

Batasan: backend mengizinkan 10 login gagal per 15 menit per IP, dan satu run memakai 2. Setiap run menambah 2 transaksi bercatatan `E2E-CYPRESS` ke database lokal.
