import { startObscura } from './playwright.obscura.mjs';

export default async function globalSetup() {
  await startObscura();
}
