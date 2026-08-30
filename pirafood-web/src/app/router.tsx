import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import type { ReactElement } from 'react';
import { FoundationPage } from '../pages/foundation-page';

const router = createBrowserRouter([{ path: '/', element: <FoundationPage /> }]);

export function AppRouter(): ReactElement {
  return <RouterProvider router={router} />;
}
