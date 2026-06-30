# ¿Es necesario usar MobX-State-Tree?

No, en absoluto — y el `UserStore` analizado es un buen ejemplo de por qué.

Mirando el código: tienes un modelo plano (3 campos string), un flag de loading, y 4 acciones (3 async, 1 síncrona). No hay árbol de modelos anidados, no hay relaciones padre-hijo, no usas `types.array`, `types.map`, ni vistas derivadas (`views`) que aprovechen el motor reactivo de MST. Es básicamente un objeto con setters async — exactamente el tipo de caso donde MST es "usar una grúa para mover una silla".

## Lo único que realmente se aprovecha de todo el paquete MST + MobX (341 KB)

- Tipado runtime de `types.model` (que TypeScript ya proporciona en compile-time, aunque no en runtime)
- Snapshots automáticos para `mst-persist`

## Alternativa con Zustand (≈1.2 KB en bundle)

Misma funcionalidad, incluyendo persistencia:

```ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ActionError, ActionResultStatus, ActionSuccess } from "../../../types/global";
import { resultOrError, ResultOrErrorResponse } from "../../../utils/global";

interface User {
  firstName?: string;
  lastName?: string;
  eMail?: string;
}

export interface LoginCredentials {
  eMail: string;
  password: string;
}

export interface UserSettings {
  firstName: string;
  lastName: string;
}

const handleResult = <T>(result: T | null, error: unknown): ActionSuccess<T> | ActionError => {
  if (error) return { status: ActionResultStatus.ERROR, error };
  if (result) return { status: ActionResultStatus.SUCCESS, result };
  return { status: ActionResultStatus.ERROR, error: "Something went wrong." };
};

interface UserStore {
  user: User | null;
  isLoading: boolean;
  getOwnUser: () => Promise<ActionSuccess<User> | ActionError>;
  saveSettings: (settings: UserSettings) => Promise<ActionSuccess<User> | ActionError>;
  login: (credentials: LoginCredentials) => Promise<ActionSuccess<User> | ActionError>;
  logout: () => void;
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,

      getOwnUser: async () => {
        set({ isLoading: true });
        try {
          const [result, error] = (await resultOrError(
            new Promise<User>((resolve) =>
              resolve({ firstName: "Aria", lastName: "Test", eMail: "linda.bolt@osapiens.com" })
            )
          )) as ResultOrErrorResponse<User>;
          if (result) set({ user: result });
          return handleResult(result, error);
        } finally {
          set({ isLoading: false });
        }
      },

      saveSettings: async (settings) => {
        const current = get().user;
        if (!current) return handleResult<User>(null, "No hay ninguna sesión iniciada.");
        set({ isLoading: true });
        try {
          const [result, error] = (await resultOrError(
            new Promise<User>((resolve) =>
              setTimeout(
                () => resolve({ firstName: settings.firstName, lastName: settings.lastName, eMail: current.eMail }),
                500
              )
            )
          )) as ResultOrErrorResponse<User>;
          if (result) set({ user: result });
          return handleResult(result, error);
        } finally {
          set({ isLoading: false });
        }
      },

      login: async (credentials) => {
        set({ isLoading: true });
        try {
          const [result, error] = (await resultOrError(
            new Promise<User>((resolve, reject) =>
              setTimeout(() => {
                if (credentials.eMail === "linda.bolt@osapiens.com" && credentials.password === "1234") {
                  resolve({ firstName: "Aria", lastName: "Test", eMail: credentials.eMail });
                } else {
                  reject("Invalid email or password.");
                }
              }, 500)
            )
          )) as ResultOrErrorResponse<User>;
          if (result) set({ user: result });
          return handleResult(result, error);
        } finally {
          set({ isLoading: false });
        }
      },

      logout: () => set({ user: null }),
    }),
    {
      name: "user-store", // localStorage key
      partialize: (state) => ({ user: state.user }), // equivalente al whitelist de mst-persist
    }
  )
);
```

### Uso en componentes

```tsx
const { user, isLoading, login, logout } = useUserStore();
```

Sin `observer()`, sin envolver providers, sin generators (`flow`) — `async/await` normal. El `partialize` cumple exactamente el rol del `whitelist: ["user"]` que tenías en `mst-persist`.

## ¿Vale la pena el cambio?

Depende de cuántos stores como este existan en la app:

- Si **todos** los stores son así de simples (objetos planos + acciones async), migrar todo a Zustand eliminaría los 341 KB de MobX + MST casi por completo, dejando solo ~1-2 KB.
- Si existe **algún otro store** con árboles anidados, validaciones complejas o que necesite el sistema de tipos en runtime de verdad, conviene mantener MST solo ahí y usar Zustand para los simples — ambas librerías conviven sin problema.

**Pregunta pendiente:** ¿el resto de los stores de la app son representativos de este patrón simple, o hay alguno con estructura más compleja? Eso determina si conviene migrar todo o aplicar un enfoque mixto.
