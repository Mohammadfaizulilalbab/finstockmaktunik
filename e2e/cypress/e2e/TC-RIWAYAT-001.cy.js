/**
 * TC-RIWAYAT-001 — Riwayat Transaksi FinStocks
 * ------------------------------------------------------------
 * Feature Set : FS-002 Transaksi Penjualan
 * Requirement : RQ-010
 * Kondisi uji : TCond-026, TCond-027, TCond-028
 *
 * Skenario    : Karyawan membuka Riwayat Transaksi lalu mencari transaksi
 *               berdasarkan kode, nama kasir, atau nama menu, dan memfilter
 *               berdasarkan status, kasir, metode pembayaran, serta tanggal.
 *
 * Data uji    : sebelum spec berjalan, satu transaksi TRANSFER berisi
 *               Jus Alpukat dibuat lewat API dengan catatan "E2E-CYPRESS ...".
 *               Semua pencarian dan filter dicek terhadap transaksi ini.
 * Setup       : login lewat API (cy.loginApi), tidak bergantung pada spec lain.
 * Defect      : test no. 6 sengaja gagal sebagai bukti DEF-01 (crash saat
 *               kolom pencarian diketik sangat cepat).
 */
describe('TC-RIWAYAT-001 — Riwayat Transaksi', () => {
  let trx; // transaksi hasil setup
  let jusAlpukat;

  // Tanggal hari ini dalam format input date (yyyy-MM-dd), zona waktu lokal
  const hariIni = () => {
    const d = new Date();
    const dua = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
  };
  const semuaBaris = (fn) => cy.get('[data-cy=riwayat-row]').each(($row) => fn(cy.wrap($row)));

  let akun; // dari cypress.env.json

  before(() => {
    cy.akunUji().then((a) => { akun = a; });
    cy.fixture('menu').then((menu) => {
      jusAlpukat = menu.jusAlpukat;
      cy.apiAuth('POST', '/transaksi', {
        items: [{ menuId: jusAlpukat.id, qty: 1, hargaSatuan: jusAlpukat.harga }],
        metode: 'TRANSFER',
        catatan: `E2E-CYPRESS ${Date.now()}`,
        namaPelanggan: 'Pelanggan E2E',
        status: 'SELESAI',
      }).then((res) => {
        expect(res.status).to.eq(201);
        trx = res.body.data;
      });
    });
  });

  beforeEach(() => {
    cy.loginApi();
    cy.intercept('GET', '**/api/transaksi*').as('riwayat');
    cy.visit('/transaksi');
    cy.wait('@riwayat');
    cy.get('[data-cy=riwayat-row]').should('have.length.greaterThan', 0);
  });

  it('1. TCond-026 — Mencari berdasarkan kode transaksi menampilkan transaksi itu saja', () => {
    cy.get('[data-cy=riwayat-search]').type(trx.kodeTransaksi);
    cy.get('[data-cy=riwayat-row]').should('have.length', 1);
    cy.get('[data-cy=riwayat-kode]').should('have.text', trx.kodeTransaksi);
    cy.screenshot('TC-RIWAYAT-001_1_cari-kode');
  });

  it('2. TCond-026 — Mencari berdasarkan nama kasir hanya menampilkan transaksi kasir itu', () => {
    const nama = akun.namaKasir;
    // Diketik dengan kecepatan manusia (120 ms/huruf). Kecepatan default Cypress
    // (10 ms/huruf) memicu defect DEF-01 yang diuji terpisah di test no. 6.
    cy.get('[data-cy=riwayat-search]').type(nama, { delay: 120 });
    semuaBaris((row) => row.find('[data-cy=riwayat-kasir]').should('have.text', nama));
    cy.contains('[data-cy=riwayat-kode]', trx.kodeTransaksi).should('be.visible');
    cy.screenshot('TC-RIWAYAT-001_2_cari-kasir');
  });

  it('3. TCond-026 — Mencari berdasarkan nama menu hanya menampilkan transaksi berisi menu itu', () => {
    cy.get('[data-cy=riwayat-search]').type(jusAlpukat.nama);
    semuaBaris((row) => row.find('[data-cy=riwayat-items]').should('contain.text', jusAlpukat.nama));
    cy.contains('[data-cy=riwayat-kode]', trx.kodeTransaksi).should('be.visible');
    cy.screenshot('TC-RIWAYAT-001_3_cari-menu');
  });

  it('4. TCond-027 — Filter status, kasir, dan metode menampilkan data yang sesuai', () => {
    const nama = akun.namaKasir;
    cy.get('[data-cy=filter-status]').select('SELESAI');
    cy.get('[data-cy=filter-kasir]').select(nama);
    cy.get('[data-cy=filter-metode]').select('TRANSFER');

    semuaBaris((row) => {
      row.find('[data-cy=riwayat-status]').should('have.text', 'Selesai');
    });
    semuaBaris((row) => row.find('[data-cy=riwayat-kasir]').should('have.text', nama));
    semuaBaris((row) => row.find('[data-cy=riwayat-metode]').should('have.text', 'TRANSFER'));
    cy.contains('[data-cy=riwayat-kode]', trx.kodeTransaksi).should('be.visible');
    cy.screenshot('TC-RIWAYAT-001_4_filter-status-kasir-metode');

    // Kombinasi yang tidak cocok dengan transaksi uji: transaksi uji harus hilang
    cy.get('[data-cy=filter-metode]').select('TUNAI');
    cy.contains('[data-cy=riwayat-kode]', trx.kodeTransaksi).should('not.exist');
  });

  it('5. TCond-028 — Filter tanggal menampilkan transaksi pada tanggal itu saja', () => {
    cy.get('[data-cy=filter-tanggal]').type(hariIni());
    // Kolom waktu memakai format id-ID yang sama dengan halaman, mis. "8 Des 2026"
    const tanggalTampil = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    semuaBaris((row) => row.find('[data-cy=riwayat-waktu]').should('contain.text', tanggalTampil));
    cy.contains('[data-cy=riwayat-kode]', trx.kodeTransaksi).should('be.visible');
    cy.screenshot('TC-RIWAYAT-001_5_filter-tanggal-hari-ini');

    // Tanggal tanpa transaksi menampilkan tabel kosong
    cy.get('[data-cy=filter-tanggal]').clear().type('2000-01-01');
    cy.get('[data-cy=riwayat-row]').should('not.exist');
    cy.get('[data-cy=riwayat-empty]').should('be.visible');
  });

  // DEF-01: test ini SENGAJA dibiarkan gagal sebagai bukti defect SUT.
  // Mengetik cepat (10 ms/huruf, mis. dari barcode scanner atau autofill per
  // karakter) di kolom pencarian membuat React melempar "Maximum update depth
  // exceeded". Diketik 120 ms/huruf atau di-paste tidak memicu error.
  it('6. TCond-026 — Pencarian tetap berfungsi saat teks diketik cepat (DEF-01)', () => {
    const nama = akun.namaKasir;
    cy.get('[data-cy=riwayat-search]').type(nama); // kecepatan default Cypress
    cy.get('[data-cy=riwayat-search]').should('have.value', nama);
    semuaBaris((row) => row.find('[data-cy=riwayat-kasir]').should('have.text', nama));
    cy.screenshot('TC-RIWAYAT-001_6_ketik-cepat');
  });
});
