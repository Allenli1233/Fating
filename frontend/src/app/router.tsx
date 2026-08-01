import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom'

import { LandingPage } from '../features/landing/LandingPage'
import { RouteScreen } from '../features/shared/RouteScreen'

export const appRoutes: RouteObject[] = [
  { path: '/', element: <LandingPage /> },
  { path: '/onboarding/birth', element: <RouteScreen title="出生信息" /> },
  { path: '/onboarding/result', element: <RouteScreen title="命盘结果" /> },
  { path: '/preferences', element: <RouteScreen title="关系模式" /> },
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
