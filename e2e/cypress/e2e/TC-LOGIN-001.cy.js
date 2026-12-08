/**
 * TC-LOGIN-001 — Login Karyawan FinStocks
 * ------------------------------------------------------------
 * Feature Set : FS-001 Autentikasi Akun
 * Requirement : RQ-001
 * Kondisi uji : TCond-001, TCond-003, TCond-004 (TDS Modul 2)
 *
 * Skenario    : Karyawan membuka halaman login, mengisi username dan
 *               password, lalu masuk ke dashboard. Kredensial yang salah
 *               atau belum terdaftar harus ditolak dengan pesan kesalahan.
 *
 * Data uji    : username & password akun uji dibaca dari cypress.env.json
 *               (tidak di-commit). Akun salah memakai nilai acak per run.
 * Catatan     : Backend membatasi 10 login GAGAL per 15 menit per IP.
 *               Spec ini memakai 2 percobaan gagal per run.
 */

describe('TC-LOGIN-001 — Login Karyawan', () => {
  const pesanGagal = 'Email/username atau password salah';
  let akun; // dari cypress.env.json

  before(() => {
    cy.akunUji().then((a) => { akun = a; });
  });

  beforeEach(() => {
    // Mulai dari kondisi belum login
    cy.clearLocalStorage();
    cy.visit('/login');
    cy.get('[data-cy=login-identifier]').should('be.visible');
  });

  it('1. TCond-001 — Login dengan username dan password benar masuk ke dashboard', () => {
    cy.intercept('POST', '**/api/auth/login').as('login');

    cy.get('[data-cy=login-identifier]').type(akun.username);
    cy.get('[data-cy=login-password]').type(akun.password, { log: false });
    cy.get('[data-cy=login-submit]').click();

    cy.wait('@login').its('response.statusCode').should('eq', 200);
    cy.location('pathname').should('eq', '/');
    cy.contains('Login berhasil!').should('be.visible');
    cy.get('[data-cy=sidebar-user-nama]').should('have.text', akun.namaKasir);
    cy.window().its('localStorage.finstocks_token').should('be.a', 'string').and('not.be.empty');
    cy.screenshot('TC-LOGIN-001_1_login-berhasil');
  });

  it('2. TCond-003 — Login dengan password salah ditolak', () => {
    cy.intercept('POST', '**/api/auth/login').as('login');

    cy.get('[data-cy=login-identifier]').type(akun.username);
    cy.get('[data-cy=login-password]').type(`Salah${Date.now()}`);
    cy.get('[data-cy=login-submit]').click();

    cy.wait('@login').its('response.statusCode').should('eq', 401);
    cy.contains(pesanGagal).should('be.visible');
    cy.location('pathname').should('eq', '/login');
    cy.window().its('localStorage.finstocks_token').should('not.exist');
    cy.screenshot('TC-LOGIN-001_2_password-salah');
  });

  it('3. TCond-004 — Login dengan username yang belum terdaftar ditolak', () => {
    cy.intercept('POST', '**/api/auth/login').as('login');

    cy.get('[data-cy=login-identifier]').type(`belumterdaftar${Date.now()}`);
    cy.get('[data-cy=login-password]').type('Password123');
    cy.get('[data-cy=login-submit]').click();

    cy.wait('@login').its('response.statusCode').should('eq', 401);
    cy.contains(pesanGagal).should('be.visible');
    cy.location('pathname').should('eq', '/login');
    cy.window().its('localStorage.finstocks_token').should('not.exist');
    cy.screenshot('TC-LOGIN-001_3_username-tidak-terdaftar');
  });
});
