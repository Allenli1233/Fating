import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom'

import { BirthPage } from '../features/birth/BirthPage'
import { ChartResultPage } from '../features/birth/ChartResultPage'
import { DiscoverPage } from '../features/discovery/DiscoverPage'
import { ConversationPage } from '../features/conversation/ConversationPage'
import { RelationshipReportPage } from '../features/reports/RelationshipReportPage'
import { RevealPage } from '../features/reports/RevealPage'
import { LandingPage } from '../features/landing/LandingPage'
import { PersonalReportPage } from '../features/personal-report/PersonalReportPage'
import { PointsPage } from '../features/points/PointsPage'
import { ProfilePreferencesPage } from '../features/profile/ProfilePreferencesPage'
import { RouteScreen } from '../features/shared/RouteScreen'

export const appRoutes: RouteObject[] = [
  { path: '/', element: <LandingPage /> },
  { path: '/onboarding/birth', element: <BirthPage /> },
  { path: '/onboarding/result', element: <ChartResultPage /> },
  { path: '/preferences', element: <ProfilePreferencesPage /> },
  { path: '/report/personal', element: <PersonalReportPage /> },
  { path: '/points', element: <PointsPage /> },
  { path: '/discover', element: <DiscoverPage /> },
  { path: '/matches/:matchId', element: <RouteScreen title="匿名匹配" /> },
  { path: '/conversations/:conversationId', element: <ConversationPage /> },
  { path: '/matches/:matchId/reveal', element: <RevealPage /> },
  { path: '/matches/:matchId/report', element: <RelationshipReportPage /> },
]

export function createAppRouter(initialEntries?: string[]) {
  if (initialEntries) {
    return createMemoryRouter(appRoutes, { initialEntries })
  }

  return createBrowserRouter(appRoutes)
}
