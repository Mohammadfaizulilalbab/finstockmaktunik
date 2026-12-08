// Konfigurasi Cypress untuk automated testing FinStocks (Modul 5 PKPL).
// SUT: frontend lokal http://localhost:5173, backend http://localhost:5001/api.
const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    viewportWidth: 1440, // layout Kasir dua kolom baru muncul di breakpoint lg
    viewportHeight: 900,
    defaultCommandTimeout: 8000,
    video: true, // rekaman tiap spec disimpan di cypress/videos sebagai bukti
    screenshotOnRunFailure: true,
    setupNodeEvents(on) {
      // Jendela headless default 1280x720 lebih kecil dari viewport, sehingga
      // screenshot disambung dari beberapa potongan. Samakan ukurannya.
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium') launchOptions.args.push('--window-size=1440,1000');
        return launchOptions;
      });
    },
    // Nilai non-rahasia dibaca dengan Cypress.expose(); kredensial akun uji ada di
    // cypress.env.json dan dibaca dengan cy.env() (aturan Cypress 16).
    expose: {
      apiUrl: 'http://localhost:5001/api',
    },
  },
});
