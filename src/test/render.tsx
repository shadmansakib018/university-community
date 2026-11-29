import type { Session } from '@supabase/supabase-js'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '@/app/routes'
import { AuthContext, type AuthState } from '@/features/auth/AuthContext'
import type { CurrentUser } from '@/features/profile/types'

/** A settled auth state for tests: signed in as `user`, or signed out when null. */
function testAuthState(user: CurrentUser | null): AuthState {
  return {
    isLoading: false,
    session: user ? ({ user: { id: user.id, email: user.email } } as unknown as Session) : null,
    user,
    profileError: null,
    signedOutByUser: false,
    reloadProfile: () => {},
    setProfile: () => {},
  }
}

/** Renders the full app route table at `path`, as a user would land on it. */
export function renderRoute(path: string, { user = null }: { user?: CurrentUser | null } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return {
    user: userEvent.setup(),
    router,
    ...render(
      <AuthContext value={testAuthState(user)}>
        <RouterProvider router={router} />
      </AuthContext>,
    ),
  }
}

/** Renders a single component inside a router so <Link> works. */
export function renderWithRouter(ui: ReactElement) {
  const router = createMemoryRouter([{ path: '*', element: ui }])
  return { user: userEvent.setup(), ...render(<RouterProvider router={router} />) }
}
