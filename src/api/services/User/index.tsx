// Zustand stores are module-level singletons with no Context/Provider, so this
// barrel just re-exports the store hook and its public types. The previous
// MST `StoreProvider` (Context + async mst-persist hydration spinner) is gone:
// `zustand/persist` rehydrates from localStorage synchronously on first read.
export { useUserStore } from "./store";
export type { User, UserInfo, LoginCredentials, UserSettings } from "./store";
