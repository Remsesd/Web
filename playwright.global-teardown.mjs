import { stopObscura } from './playwright.obscura.mjs';

export default async function globalTeardown() {
  stopObscura();
}
