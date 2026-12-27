import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './specs',
  globalSetup: './global-setup.js',
  timeout: 20_000,
  expect: { timeout: 5_000 },
  workers: 1, // tüm testler aynı veritabanını paylaşıyor
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:13000',
    channel: 'chrome', // bilgisayardaki Google Chrome kullanılır, ayrıca tarayıcı indirilmez
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
  },
})
