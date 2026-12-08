// Custom command yang dipakai bersama oleh semua spec FinStocks.

// Ubah teks Rupiah ("Rp 75.000", spasi bisa berupa NBSP) menjadi angka 75000.
export const rupiahKeAngka = (teks) => Number(String(teks).replace(/\D/g, ''));

// Baca akun uji dari cypress.env.json. Cypress 16 hanya mengizinkan nilai
// sensitif dibaca lewat cy.env(); log dimatikan supaya password tidak tampil.
Cypress.Commands.add('akunUji', () =>
  cy.env(['username', 'password', 'namaKasir'], { log: false }).then((akun) => {
    expect(akun.username, 'username di cypress.env.json').to.be.a('string').and.not.be.empty;
    expect(akun.password, 'password di cypress.env.json').to.be.a('string').and.not.be.empty;
    return akun;
  })
);

// Ambil token akun uji langsung dari API login.
const ambilToken = () =>
  cy.akunUji().then(({ username, password }) =>
    cy.request({
      method: 'POST',
      url: `${Cypress.expose('apiUrl')}/auth/login`,
      body: { identifier: username, password },
      log: false,
    }).its('body.data')
  );

// Login lewat API lalu simpan token ke localStorage, persis seperti yang
// dilakukan useAuthStore setelah login dari form. Dipakai sebagai setup di spec
// selain TC-LOGIN-001 supaya tiap spec tidak bergantung pada spec lain.
// cy.session menyimpan sesi ini sehingga API login tidak dipanggil berulang.
Cypress.Commands.add('loginApi', () => {
  cy.session('karyawan-uji', () => {
    ambilToken().then(({ token, user }) => {
      window.localStorage.setItem('finstocks_token', token);
      window.localStorage.setItem('finstocks_user', JSON.stringify(user));
    });
  }, {
    validate() {
      // Sesi dianggap masih berlaku kalau token diterima oleh /auth/me
      cy.request({
        url: `${Cypress.expose('apiUrl')}/auth/me`,
        headers: { Authorization: `Bearer ${window.localStorage.getItem('finstocks_token')}` },
      }).its('status').should('eq', 200);
    },
  });
});

// Kirim request API sebagai akun uji. Dipakai untuk menyiapkan dan memeriksa
// data, bukan untuk langkah yang sedang diuji.
Cypress.Commands.add('apiAuth', (method, path, body) =>
  ambilToken().then(({ token }) =>
    cy.request({
      method,
      url: `${Cypress.expose('apiUrl')}${path}`,
      body,
      headers: { Authorization: `Bearer ${token}` },
    })
  )
);
