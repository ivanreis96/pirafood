import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import type { ReactElement } from 'react';
import { FoundationPage } from '../pages/foundation/foundation-page';
import { RegisterPage } from '../pages/auth/register-page';
import { LoginPage } from '../pages/auth/login-page';
import { AccountPage } from '../pages/account/account-page';
import { EstablishmentPage } from '../pages/establishments/establishment-page';
import { ProductsPage } from '../pages/products/products-page';
import { PublicCatalogPage } from '../pages/public/public-catalog-page';
import { ProtectedRoute } from '../features/auth/protected-route';

const router = createBrowserRouter([
  { path: '/', element: <FoundationPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/e/:establishmentId', element: <PublicCatalogPage /> },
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
  {
    path: '/establishments/:establishmentId/products',
    element: (
      <ProtectedRoute>
        <ProductsPage />
      </ProtectedRoute>
    ),
  },
]);

export function AppRouter(): ReactElement {
  return <RouterProvider router={router} />;
}
