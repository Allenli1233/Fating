import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom'

import { BirthPage } from '../features/birth/BirthPage'
import { ChartResultPage } from '../features/birth/ChartResultPage'
import { LandingPage } from '../features/landing/LandingPage'
import { ProfilePreferencesPage } from '../features/profile/ProfilePreferencesPage'
import { RouteScreen } from '../features/shared/RouteScreen'

export const appRoutes: RouteObject[] = [
  { path: '/', element: <LandingPage /> },
  { path: '/onboarding/birth', element: <BirthPage /> },
  { path: '/onboarding/result', element: <ChartResultPage /> },
  { path: '/preferences', element: <ProfilePreferencesPage /> },
  { path: '/discover', element: <RouteScreen title="今日推荐" /> },
  { path: '/matches/:matchId', element: <RouteScreen title="匿名匹配" /> },
  { path: '/conversations/:conversationId', element: <RouteScreen title="默契聊天" /> },
  { path: '/matches/:matchId/reveal', element: <RouteScreen title="身份揭晓" /> },
  { path: '/matches/:matchId/report', element: <RouteScreen title="关系报告" /> },
]

export function createAppRouter(initialEntries?: string[]) {
  if (initialEntries) {
    return createMemoryRouter(appRoutes, { initialEntries })
  }

  return createBrowserRouter(appRoutes)
}
