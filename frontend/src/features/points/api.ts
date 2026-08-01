import { apiRequest } from '../../lib/api'

export type PointsBalance = {
  balance: number
  // 后端可能返回完成度/累计等附加字段，保留为可选。
  completion_percent?: number
  lifetime_earned?: number
}

export type RedeemPackage = 'single' | 'triple'

export type RedeemResult = {
  balance: number
  redeemed: number
  package: string
}

// 从多个可能的字段名里取第一个数字，做后端契约字段兜底。
function pickNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return undefined
}

// 积分余额：身份由令牌决定。
// 后端 BalanceRead 返回 { points_balance }，历史/测试里也可能是 { balance }，两者都兜底。
export async function getPointsBalance(): Promise<PointsBalance> {
  const raw = await apiRequest<Record<string, unknown>>('/api/points/balance')
  const balance = pickNumber(raw.points_balance, raw.balance) ?? 0
  const completion = pickNumber(raw.completion_percent, raw.profile_completion_percent)
  const lifetime = pickNumber(raw.lifetime_earned)
  return {
    balance,
    ...(completion !== undefined ? { completion_percent: completion } : {}),
    ...(lifetime !== undefined ? { lifetime_earned: lifetime } : {}),
  }
}

// 模拟兑换：single / triple 两种套餐。
// 后端 RedeemResult 返回 { points_balance, recommendations_granted }，兼容 { balance, redeemed }。
export async function redeemPoints(pkg: RedeemPackage): Promise<RedeemResult> {
  const raw = await apiRequest<Record<string, unknown>>('/api/points/redeem', {
    method: 'POST',
    body: JSON.stringify({ package: pkg }),
  })
  return {
    balance: pickNumber(raw.points_balance, raw.balance) ?? 0,
    redeemed: pickNumber(raw.recommendations_granted, raw.redeemed) ?? 0,
    package: typeof raw.package === 'string' ? raw.package : pkg,
  }
}
