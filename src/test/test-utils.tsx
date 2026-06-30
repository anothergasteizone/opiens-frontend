import { ReactElement, ReactNode } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { osapiens } from "../themes";

interface ProviderOptions extends Omit<RenderOptions, "wrapper"> {
  /** Initial router entry. Defaults to "/". */
  route?: string;
}

/**
 * Render a component with the same providers the app relies on:
 * - the real `osapiens.light` theme (components read `theme.tokens.header.height`),
 * - a `MemoryRouter` (AvatarMenu uses `useNavigate`, AppHeader uses `<Link>`).
 *
 * The Zustand user store is a module-level singleton with no Provider, so it is
 * always available via `useUserStore` — no wrapper needed (see `setup.ts` for the
 * per-test reset). i18n needs no provider either: importing `../i18n` (done in
 * `setup.ts`) initialises the singleton and `initReactI18next` wires it globally.
 */
export function renderWithProviders(
  ui: ReactElement,
  options: ProviderOptions = {}
) {
  const { route = "/", ...rtlOptions } = options;

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <ThemeProvider theme={osapiens.light}>
      <MemoryRouter
        initialEntries={[route]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        {children}
      </MemoryRouter>
    </ThemeProvider>
  );

  return render(ui, { wrapper: Wrapper, ...rtlOptions });
}

export * from "@testing-library/react";
export { default as userEvent } from "@testing-library/user-event";
export { default as i18n } from "../i18n";
