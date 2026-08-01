import { apiRequest } from '../../lib/api'

// 报告返回结构：与后端 ReportPayload 对齐（content 为动态字段字典）。
export type ReportPayload = {
  report_id: string
  task_type: string
  source: string
  content: Record<string, unknown>
}

export type DemoPayment = {
  payment_id: string
  status: string
  is_demo: boolean
}

// 付费报告类型，与后端 LOCKED_TASKS 对齐。
export type PaidReportType = 'career_report' | 'wealth_report' | 'marriage_report'

// 免费个人五行报告：身份由令牌决定，无需查询参数。
export function getFreePersonalReport() {
  return apiRequest<ReportPayload>('/api/reports/personal/free')
}

// 拉取已解锁的付费报告；未解锁时后端返回 402。
export function getPaidReport(reportType: PaidReportType) {
  return apiRequest<ReportPayload>(`/api/reports/personal/${reportType}`)
}

// 模拟支付解锁：付款人身份由令牌决定，请求体不含 user_id。
export function unlockReport(reportType: PaidReportType, displayPriceCents: number) {
  return apiRequest<DemoPayment>('/api/demo-payments', {
    method: 'POST',
    body: JSON.stringify({ report_type: reportType, display_price_cents: displayPriceCents }),
  })
}
