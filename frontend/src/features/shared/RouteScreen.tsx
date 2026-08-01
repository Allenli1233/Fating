interface RouteScreenProps {
  title: string
}

export function RouteScreen({ title }: RouteScreenProps) {
  return (
    <AppShell>
      <main className="route-screen">
        <span className="route-screen__eyebrow">FATING · 五行有缘</span>
        <h1>{title}</h1>
      </main>
    </AppShell>
  )
}
import { AppShell } from '../../components/AppShell'
