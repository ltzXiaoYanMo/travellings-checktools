import api, { call, listOf } from './client'

// 与后端 AppealBodyParser.normalizeDomain 同一口径：小写、去 www. 前缀，只保留 host。
// 站点链接与申诉 Issue 解析出的域名都按这个口径对齐，才能匹配上。
export function normalizeDomain(value) {
  if (!value) return null
  const raw = String(value).trim()
  if (!raw) return null
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`)
    if (!['http:', 'https:'].includes(url.protocol)) return null
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    return host.includes('.') ? host : null
  } catch {
    return null
  }
}

// 同一域名可能有多条申诉：优先仍在处理中（open）的；否则取 GitHub 更新时间最新的。
function preferAppeal(candidate, current) {
  if ((candidate.state === 'open') !== (current.state === 'open')) return candidate.state === 'open'
  return String(candidate.githubUpdatedAt || '') > String(current.githubUpdatedAt || '')
}

// 申诉缓存列表（登录后可读）：后端定时同步自 GitHub 主仓库「反馈」Issue
export async function fetchAppeals() {
  return listOf(await call(api.get('/appeals')))
}

// 拉取公开申诉缓存，返回 域名 → 申诉 的 Map。
// 后端未升级/接口失败时由调用方降级为无徽章，不影响主流程。
export async function fetchAppealMap() {
  const map = new Map()
  for (const appeal of await fetchAppeals()) {
    for (const domain of appeal.domains || []) {
      const key = normalizeDomain(domain)
      if (!key) continue
      const prev = map.get(key)
      if (!prev || preferAppeal(appeal, prev)) map.set(key, appeal)
    }
  }
  return map
}

// 提交成功后把票据立即写入本地申诉缓存：后端虽已 upsert 缓存，但等下一次拉取
// 会让徽章停留在「发起申诉」，可能诱导重复建 Issue。这里构造与 AppealDto 同形的 open 记录。
export function appealFromTicket(ticket, url) {
  const domain = normalizeDomain(url)
  return {
    issueNumber: ticket.issueNumber,
    state: 'open',
    htmlUrl: ticket.htmlUrl,
    domains: domain ? [domain] : [],
    githubUpdatedAt: new Date().toISOString()
  }
}

// 返回合并了新票据的新 Map（不改原 Map）：同域名已有记录时按 preferAppeal 口径取舍，
// 新票据是 open 且更新时间最新，正常都会胜出（覆盖已关闭的旧申诉）。
export function mergeAppealTicket(map, ticket, url) {
  const key = normalizeDomain(url)
  if (!key || !ticket) return map
  const appeal = appealFromTicket(ticket, url)
  const prev = map.get(key)
  if (prev && !preferAppeal(appeal, prev)) return map
  const next = new Map(map)
  next.set(key, appeal)
  return next
}

// 列表展示顺序：处理中（open）在前，其余按 GitHub 更新时间倒序
export function sortAppeals(list) {
  return [...list].sort((a, b) => {
    const openDiff = (b.state === 'open') - (a.state === 'open')
    if (openDiff !== 0) return openDiff
    return String(b.githubUpdatedAt || '').localeCompare(String(a.githubUpdatedAt || ''))
  })
}

// 公开申诉提交（无需登录）：后端直建 GitHub Issue，返回票据 { issueNumber, htmlUrl }
export async function submitAppeal({ url, reason, detail }) {
  const body = await call(api.post('/appeals', { url, reason, detail }))
  return body.data
}

// 手动同步：仅维护组（后端门禁）
export async function syncAppeals() {
  const body = await call(api.post('/appeals/sync'))
  return body.data
}