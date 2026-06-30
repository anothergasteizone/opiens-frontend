import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import i18n from "../i18n";
import { useUserStore } from "../api/services/User";

// i18n and the Zustand user store are module-level singletons. Reset shared
// state after every test so user/language/persistence choices don't bleed
// between tests (i18next caches the active language in localStorage["i18nextLng"];
// the Zustand store keeps its in-memory state across tests).
afterEach(async () => {
  useUserStore.setState({ user: null, isLoading: false });
  localStorage.clear();
  await i18n.changeLanguage("en");
});
