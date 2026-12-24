const { defineConfig } = require('@playwright/test');

// Port réglable (PORT=4180) : plusieurs copies de travail peuvent tester en même temps.
const PORT = process.env.PORT || 4173;

module.exports = defineConfig({
  testDir: './tests',
  reporter: 'line',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: 'chrome',
    locale: 'fr-FR',
    colorScheme: 'dark',
    // Son coupé pendant les tests (vidéos, bips).
    launchOptions: { args: ['--mute-audio'] }
  },
  webServer: {
    command: `npm start -- --listen ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: true
  }
});
