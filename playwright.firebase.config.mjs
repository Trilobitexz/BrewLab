import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config.mjs';

export default defineConfig({
  ...baseConfig,
  testIgnore: [],
  testMatch: ['**/firebase-account-session.spec.mjs'],
  projects: baseConfig.projects.filter((project) => project.name === 'desktop-chromium')
});
