export type TimePeriod = 'exact' | 'morning' | 'afternoon' | 'unknown'

export interface BirthProfilePayload {
  user_id: string
  birth_date: string
  exact_time: string | null
  time_period: TimePeriod
  city: string
  latitude: number
  longitude: number
  gender: string
}

export interface ChartResult {
  resolved_local_time: string
  true_solar_time: string
  time_accuracy: string
  four_pillars: Record<'year' | 'month' | 'day' | 'hour', string>
  day_master: string
  day_element: string
  yin_yang: string
  five_elements: Record<'wood' | 'fire' | 'earth' | 'metal' | 'water', number>
  strength_type: string
  personality: {
    code: string
    name: string
    summary: string
  }
  calculation_version: string
}

export interface DemoResetResult {
  user: { id: string; nickname: string }
  candidate_count: number
}
