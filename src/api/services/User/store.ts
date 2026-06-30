import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  ActionError,
  ActionResultStatus,
  ActionSuccess
} from "../../../types/global";
import { resultOrError, ResultOrErrorResponse } from "../../../utils/global";

export interface User {
  firstName?: string;
  lastName?: string;
  eMail?: string;
}

// Kept as a named export because consumers (e.g. AvatarMenu) import it; the user
// shape and the "info" shape are identical.
export type UserInfo = User;

// Demo credentials are injected at build time from `.env` (see `.env.example`).
// Vite reads VITE_-prefixed vars and inlines them into the bundle, so they are
// no longer hardcoded in the source.
const DEMO_USER_EMAIL = import.meta.env.VITE_DEMO_USER_EMAIL;
const DEMO_USER_PASSWORD = import.meta.env.VITE_DEMO_USER_PASSWORD;

if (import.meta.env.DEV && (!DEMO_USER_EMAIL || !DEMO_USER_PASSWORD)) {
  console.warn(
    "[UserStore] Missing VITE_DEMO_USER_EMAIL / VITE_DEMO_USER_PASSWORD. " +
      "Run `cp .env.example .env` so the demo login works."
  );
}

export interface LoginCredentials {
  eMail: string;
  password: string;
}

export interface UserSettings {
  firstName: string;
  lastName: string;
}

const handleResult = <T>(
  result: T | null,
  error: Error | null
): ActionSuccess<T> | ActionError => {
  if (error) {
    return { status: ActionResultStatus.ERROR, error };
  }
  if (result) {
    return { status: ActionResultStatus.SUCCESS, result };
  }
  return {
    status: ActionResultStatus.ERROR,
    error: new Error("Something went wrong.")
  };
};

interface UserState {
  user: User | null;
  isLoading: boolean;
  login: (
    credentials: LoginCredentials
  ) => Promise<ActionSuccess<User> | ActionError>;
  saveSettings: (
    settings: UserSettings
  ) => Promise<ActionSuccess<User> | ActionError>;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,

      saveSettings: async (settings) => {
        const current = get().user;
        if (!current) {
          return handleResult<User>(
            null,
            new Error("No session is currently active.")
          );
        }

        set({ isLoading: true });
        try {
          const [result, error]: ResultOrErrorResponse<User> =
            await resultOrError(
              new Promise<User>((resolve) =>
                setTimeout(
                  () =>
                    resolve({
                      firstName: settings.firstName,
                      lastName: settings.lastName,
                      eMail: current.eMail
                    }),
                  500
                )
              )
            );

          if (result) {
            set({
              user: {
                ...get().user,
                firstName: result.firstName,
                lastName: result.lastName
              }
            });
          }
          return handleResult(result, error);
        } finally {
          set({ isLoading: false });
        }
      },

      login: async (credentials) => {
        set({ isLoading: true });
        try {
          const [result, error]: ResultOrErrorResponse<User> =
            await resultOrError(
              new Promise<User>((resolve, reject) =>
                // Keep to fake server.
                setTimeout(() => {
                  if (
                    credentials.eMail === DEMO_USER_EMAIL &&
                    credentials.password === DEMO_USER_PASSWORD
                  ) {
                    resolve({
                      firstName: "Aria",
                      lastName: "Test",
                      eMail: credentials.eMail
                    });
                  } else {
                    reject(new Error("Invalid email or password."));
                  }
                }, 500)
              )
            );

          if (result) {
            set({ user: result });
          }
          return handleResult(result, error);
        } finally {
          set({ isLoading: false });
        }
      },

      logout: () => set({ user: null })
    }),
    {
      name: "userStore", // localStorage key (same as the previous mst-persist key)
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }) // == mst-persist whitelist:["user"]
    }
  )
);
