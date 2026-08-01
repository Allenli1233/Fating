interface RouteScreenProps {
  title: string
}

export function RouteScreen({ title }: RouteScreenProps) {
  return (
    <main>
      <h1>{title}</h1>
    </main>
  )
}
