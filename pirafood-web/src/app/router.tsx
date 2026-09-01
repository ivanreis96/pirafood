import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import type { ReactElement } from 'react';
import { FoundationPage } from '../pages/foundation-page';
import { RegisterPage } from '../pages/register-page';
import { LoginPage } from '../pages/login-page';
import { AccountPage } from '../pages/account-page';
import { EstablishmentPage } from '../pages/establishment-page';
import { ProtectedRoute } from '../features/auth/protected-route';

const router = createBrowserRouter([
  { path: '/', element: <FoundationPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/account',
    element: (
      <ProtectedRoute>
        <AccountPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/establishments/:id',
    element: (
      <ProtectedRoute>
        <EstablishmentPage />
      </ProtectedRoute>
    ),
  },
]);

export function AppRouter(): ReactElement {
  return <RouterProvider router={router} />;
}
