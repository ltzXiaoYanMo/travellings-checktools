import api, { call } from './client'

// 把看过的站点记进「本轮已巡查」进度。
//
// 随机巡查原本只走上游 /random + /action/edit，完全不碰进度，导致「待巡查
// 站点」永远是满的。这条是 checktools 自己的接口，与上游无关。
//
// 失败不抛给调用方：巡查结果已经保存成功了，进度没记上只影响统计口径，
// 不该让操作者以为站点没保存。
//
// statusChanged 表示人工保存的状态与站点原状态是否不同。相符时只是复核确认、
// 没带来新信息：仍记进本轮进度，但后端不会刷新巡查机器人的 30 天免检时间，
// 机器人下一轮照常巡查该站。
export async function markSitesChecked(siteIds, source, statusChanged = true) {
  if (!Array.isArray(siteIds) || siteIds.length === 0) return 0
  try {
    const body = await call(api.post('/sites/checked', { siteIds, source, statusChanged }))
    return body.data?.updated ?? 0
  } catch {
    return 0
  }
}
