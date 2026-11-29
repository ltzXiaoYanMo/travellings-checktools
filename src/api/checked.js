import api, { call } from './client'

// 把看过的站点记进「本轮已巡查」进度。
//
// 随机巡查原本只走上游 /random + /action/edit，完全不碰进度，导致「待巡查
// 站点」永远是满的。这条是 checktools 自己的接口，与上游无关。
//
// 失败不抛给调用方：巡查结果已经保存成功了，进度没记上只影响统计口径，
// 不该让操作者以为站点没保存。
export async function markSitesChecked(siteIds, source) {
  if (!Array.isArray(siteIds) || siteIds.length === 0) return 0
  try {
    const body = await call(api.post('/sites/checked', { siteIds, source }))
    return body.data?.updated ?? 0
  } catch {
    return 0
  }
}
