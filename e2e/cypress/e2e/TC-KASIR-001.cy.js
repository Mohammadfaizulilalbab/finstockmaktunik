/**
 * TC-KASIR-001 — Kasir (Buat Transaksi) FinStocks
 * ------------------------------------------------------------
 * Feature Set : FS-002 Transaksi Penjualan
 * Requirement : RQ-007, RQ-008
 * Kondisi uji : TCond-019, TCond-020, TCond-022, TCond-023, TCond-024
 *
 * Skenario    : Karyawan membuka Kasir, memilih menu, mengatur jumlah item,
 *               memilih metode pembayaran, lalu menyimpan transaksi. Total
 *               harus selalu sama dengan jumlah (harga x qty) tiap menu.
 *
 * Data uji    : harga menu dari cypress/fixtures/menu.json (data seed).
 *               Transaksi yang disimpan diberi catatan "E2E-CYPRESS ..."
 *               supaya bisa dibedakan dari transaksi asli di database.
 * Setup       : login lewat API (cy.loginApi), tidak bergantung pada spec lain.
 */
import { rupiahKeAngka } from '../support/commands';

describe('TC-KASIR-001 — Kasir (Buat Transaksi)', () => {
  let menu;

  // Klik kartu menu di kolom kiri berdasarkan namanya
  const pilihMenu = (nama) => cy.contains('[data-cy=menu-card]', nama).click();
  // Ambil baris keranjang berdasarkan nama menu
  const barisKeranjang = (nama) => cy.contains('[data-cy=cart-item-nama]', nama).parents('[data-cy=cart-item]');
  // Pastikan total di layar sama dengan angka yang diharapkan
  const cekTotal = (angka) =>
    cy.get('[data-cy=cart-total]').invoke('text').then(rupiahKeAngka).should('eq', angka);

  let akun; // dari cypress.env.json

  before(() => {
    cy.akunUji().then((a) => { akun = a; });
    cy.fixture('menu').then((data) => { menu = data; });
  });

  beforeEach(() => {
    cy.loginApi();
    cy.visit('/kasir');
    // Tunggu daftar menu selesai dimuat sebelum berinteraksi
    cy.get('[data-cy=menu-card]').should('have.length.greaterThan', 0);
  });

  it('1. TCond-020 — Keranjang kosong: total Rp 0 dan tombol simpan nonaktif', () => {
    cy.get('[data-cy=cart-empty]').should('be.visible');
    cekTotal(0);
    cy.get('[data-cy=btn-simpan]').should('be.disabled');
    cy.get('[data-cy=btn-simpan-cetak]').should('be.disabled');
    cy.screenshot('TC-KASIR-001_1_keranjang-kosong');
  });

  it('2. TCond-022 — Total berubah sesuai saat jumlah item ditambah dan dikurangi', () => {
    const { nama, harga } = menu.ayamBakar;
    pilihMenu(nama);
    barisKeranjang(nama).find('[data-cy=cart-plus]').click().click();

    barisKeranjang(nama).find('[data-cy=cart-qty]').should('have.text', '3');
    barisKeranjang(nama).find('[data-cy=cart-subtotal]').invoke('text').then(rupiahKeAngka).should('eq', harga * 3);
    cekTotal(harga * 3);

    barisKeranjang(nama).find('[data-cy=cart-minus]').click();
    barisKeranjang(nama).find('[data-cy=cart-qty]').should('have.text', '2');
    cekTotal(harga * 2);
    cy.screenshot('TC-KASIR-001_2_ubah-jumlah');
  });

  it('3. TCond-023 — Mengurangi item bernilai 1 menghapusnya dari keranjang', () => {
    const { nama, harga } = menu.esTehManis;
    pilihMenu(nama);
    cekTotal(harga);

    barisKeranjang(nama).find('[data-cy=cart-minus]').click();
    cy.get('[data-cy=cart-item]').should('not.exist');
    cy.get('[data-cy=cart-empty]').should('be.visible');
    cekTotal(0);
    cy.screenshot('TC-KASIR-001_3_item-terhapus');
  });

  it('4. TCond-024 — Total beberapa menu sama dengan jumlah seluruh subtotal', () => {
    const { ayamBakar, esTehManis, nasiPutih } = menu;
    pilihMenu(ayamBakar.nama);
    pilihMenu(ayamBakar.nama); // klik kartu yang sama menambah qty
    pilihMenu(esTehManis.nama);
    pilihMenu(nasiPutih.nama);
    pilihMenu(nasiPutih.nama);

    const diharapkan = ayamBakar.harga * 2 + esTehManis.harga * 1 + nasiPutih.harga * 2;
    cy.get('[data-cy=cart-item]').should('have.length', 3);

    // Jumlahkan subtotal yang tampil, lalu bandingkan dengan total
    cy.get('[data-cy=cart-subtotal]').then(($el) => {
      const jumlahSubtotal = [...$el].reduce((s, el) => s + rupiahKeAngka(el.innerText), 0);
      expect(jumlahSubtotal, 'jumlah subtotal').to.eq(diharapkan);
    });
    cekTotal(diharapkan);
    cy.screenshot('TC-KASIR-001_4_total-beberapa-menu');
  });

  it('5. TCond-019 — Menyimpan transaksi dengan metode QRIS tercatat di riwayat', () => {
    const { ayamBakar, esTehManis } = menu;
    const penanda = `E2E-CYPRESS ${Date.now()}`;
    const diharapkan = ayamBakar.harga + esTehManis.harga;
    cy.intercept('POST', '**/api/transaksi').as('simpan');

    pilihMenu(ayamBakar.nama);
    pilihMenu(esTehManis.nama);
    cy.get('[data-cy=metode-QRIS]').click().should('have.attr', 'aria-pressed', 'true');
    cy.get('[data-cy=input-catatan]').type(penanda);
    cy.get('[data-cy=btn-simpan]').click();

    cy.wait('@simpan').then(({ request, response }) => {
      expect(response.statusCode).to.eq(201);
      expect(request.body.metode).to.eq('QRIS');
      expect(request.body.items).to.have.length(2);
      cy.wrap(response.body.data.id).as('idTransaksi');
    });

    cy.contains('Transaksi Berhasil!').should('be.visible');
    cy.get('[data-cy=trx-success-total]').invoke('text').then(rupiahKeAngka).should('eq', diharapkan);
    cy.get('[data-cy=trx-success-metode]').should('contain.text', 'QRIS');
    cy.screenshot('TC-KASIR-001_5_transaksi-tersimpan');

    // Transaksi yang sama muncul di data riwayat atas nama kasir yang login
    cy.get('@idTransaksi').then((id) => {
      cy.apiAuth('GET', '/transaksi?limit=50').its('body.data').then((daftar) => {
        const trx = daftar.find((t) => t.id === id);
        expect(trx, 'transaksi di riwayat').to.exist;
        expect(trx.catatan).to.eq(penanda);
        expect(Number(trx.total)).to.eq(diharapkan);
        expect(trx.kasir.username).to.eq(akun.username);
      });
    });

    // Tombol Transaksi Baru mengosongkan keranjang
    cy.get('[data-cy=btn-transaksi-baru]').click();
    cy.get('[data-cy=cart-empty]').should('be.visible');
  });
});
