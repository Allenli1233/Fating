import { RouterProvider } from 'react-router-dom'

import { IconSprite } from '../components/IconSprite'
import { AppProviders } from './providers'
import { createAppRouter } from './router'

const router = createAppRouter()

export function App() {
  return (
    <AppProviders>
      {/* Hidden SVG symbol sheet — makes <Icon name="..." /> resolve app-wide. */}
      <IconSprite />
      <RouterProvider router={router} />
    </AppProviders>
  )
}
