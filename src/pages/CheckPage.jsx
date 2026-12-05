import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Link,
  Snackbar,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded'
import { useCallback, useEffect, useState } from 'react'
import {
  fetchRandomGoSite,
  TAG_OPTIONS,
  tagLabel,
  SITE_STATUS_OPTIONS,
  normalizeTags,
  safeSiteUrl,
  travellingsErrorMessage,
  updateSiteInspection
} from '../api/travellings'
import { markSitesChecked } from '../api/checked'
import { fetchAppealMap, mergeAppealTicket, normalizeDomain } from '../api/appeals'
import AppealBadge from '../components/AppealBadge'
import IssueLink from '../components/IssueLink'

// 开发提示仅输出到控制台（DevTools 可见），页面不再展示。
console.info(
  '[CheckPage] 随机接口固定请求 tag=go，并在前端再次校验 go 是完整标签，避免匹配到包含相同字符的其他 Tag。'
)
console.info(
  '[CheckPage] 修改由工具后端使用开往 API 服务账号提交；无需加入 GitHub org，也无需登录开往 API 管理员账号。' +
    '操作权限仍以工具账号为准，审计记录保留实际操作者；若服务凭证未配置或已失效，请联系维护者。'
)

function CheckPage() {
  const [currentSite, setCurrentSite] = useState(null)
  const [tagInput, setTagInput] = useState('')
  const [statusInput, setStatusInput] = useState('RUN')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' })
  // 申诉缓存：加载失败静默降级为无徽章，不影响巡查主流程
  const [appeals, setAppeals] = useState({ ready: false, map: new Map() })

  useEffect(() => {
    let cancelled = false
    fetchAppealMap()
      .then((map) => {
        if (!cancelled) setAppeals({ ready: true, map })
      })
      .catch(() => {
        if (!cancelled) setAppeals({ ready: true, map: new Map() })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const showToast = useCallback((message, severity = 'success') => {
    setToast({ open: true, message, severity })
  }, [])

  const startRandomCheck = useCallback(async () => {
    if (loading || saving) return

    const inspectionWindow = window.open('about:blank', '_blank')
    if (inspectionWindow) {
      inspectionWindow.opener = null
      inspectionWindow.document.title = '正在获取随机巡查站点…'
      inspectionWindow.document.body.textContent = '正在获取随机巡查站点…'
    }

    setLoading(true)
    try {
      const site = await fetchRandomGoSite()
      setCurrentSite(site)
      setTagInput(normalizeTags(site.tag))
      setStatusInput(site.status || 'RUN')

      if (inspectionWindow) {
        inspectionWindow.location.replace(site.url)
      } else {
        showToast('浏览器拦截了新窗口，请点击站点链接打开', 'warning')
      }
    } catch (error) {
      inspectionWindow?.close()
      showToast(travellingsErrorMessage(error, '获取随机站点失败'), 'error')
    } finally {
      setLoading(false)
    }
  }, [loading, saving, showToast])

  const toggleQuickTag = useCallback((tag) => {
    setTagInput((value) => {
      const tags = normalizeTags(value).split(',').filter(Boolean)
      return tags.includes(tag) ? tags.filter((item) => item !== tag).join(',') : normalizeTags([...tags, tag].join(','))
    })
  }, [])

  const saveInspection = useCallback(async () => {
    if (!currentSite || saving) return

    const normalizedTag = normalizeTags(tagInput)
    if (!normalizedTag) {
      showToast('Tag 不能为空；当前 API 不支持清空 Tag', 'warning')
      return
    }

    setSaving(true)
    try {
      const requestedId = currentSite.id
      // 必须在保存前取原状态：保存成功后 currentSite 会被更新成新状态，再比就永远相等了
      const originalStatus = currentSite.status
      const updatedSite = await updateSiteInspection(requestedId, { tag: normalizedTag, status: statusInput })
      const updatedTag = normalizeTags(updatedSite.tag ?? normalizedTag)
      setCurrentSite((site) => {
        if (site?.id !== requestedId) return site
        return { ...site, ...updatedSite, url: site.url, tag: updatedTag, status: updatedSite.status || statusInput }
      })
      setTagInput(updatedTag)
      setStatusInput(updatedSite.status || statusInput)
      // 记进度：这个站已经人工看过。失败不影响上面的保存结果，
      // 只是「待巡查」统计会少记一条，所以不打断流程。
      // 状态与原状态相符只是复核确认：记进度，但不让机器人免检（后端据 statusChanged 处理）
      const statusChanged = (updatedSite.status || statusInput) !== originalStatus
      const marked = await markSitesChecked([requestedId], '随机巡查', statusChanged)
      showToast(marked > 0 ? '状态与 Tag 修改成功，已计入本轮巡查' : '状态与 Tag 修改成功')
    } catch (error) {
      showToast(travellingsErrorMessage(error, '状态与 Tag 修改失败'), 'error')
    } finally {
      setSaving(false)
    }
  }, [currentSite, saving, showToast, statusInput, tagInput])

  const safeCurrentUrl = (() => {
    try {
      return currentSite ? safeSiteUrl(currentSite.url) : null
    } catch {
      return null
    }
  })()

  return (
    <Box className="mx-auto max-w-4xl">
      <Box className="flex flex-wrap items-end justify-between gap-3">
        <Box>
          <Typography variant="h4" className="font-semibold text-slate-900">
            网站巡查
          </Typography>
          <Typography color="text.secondary" className="mt-1">
            随机抽取带 go 标签的站点；发现标签不准确时可直接修改。
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <ShuffleRoundedIcon />}
          onClick={startRandomCheck}
          disabled={loading || saving}
        >
          {currentSite ? '换一个并打开' : '随机巡查并打开'}
        </Button>
      </Box>

      {!currentSite ? (
        <Card className="mt-5 rounded-2xl">
          <CardContent className="py-10 text-center">
            <ShuffleRoundedIcon color="action" sx={{ fontSize: 48 }} />
            <Typography variant="h6" className="mt-2">
              尚未抽取巡查站点
            </Typography>
            <Typography color="text.secondary" className="mt-1">
              点击“随机巡查并打开”，站点将在新窗口中打开。
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card className="mt-5 rounded-2xl">
          <CardContent>
            <Box className="flex flex-wrap items-start justify-between gap-3">
              <Box className="min-w-0">
                <Typography variant="h5" className="font-semibold">
                  {currentSite.name || '未命名站点'}
                </Typography>
                {safeCurrentUrl ? (
                  <Link
                    href={safeCurrentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 break-all"
                  >
                    {safeCurrentUrl}
                    <OpenInNewRoundedIcon fontSize="small" />
                  </Link>
                ) : (
                  <Typography color="error" className="mt-1">
                    站点链接无效，已禁止打开
                  </Typography>
                )}
              </Box>
              <Box className="flex shrink-0 items-center gap-2">
                <AppealBadge
                  appeal={appeals.map.get(normalizeDomain(currentSite.url)) || null}
                  site={currentSite}
                  ready={appeals.ready}
                  onAppealCreated={(ticket) =>
                    setAppeals((prev) => ({ ready: true, map: mergeAppealTicket(prev.map, ticket, currentSite.url) }))
                  }
                />
                <Chip label={`ID ${currentSite.id}`} size="small" />
                <IssueLink issue={currentSite.issue} />
              </Box>
            </Box>

            <Box className="mt-6 border-t border-slate-200 pt-5">
              <Box className="mb-3 flex items-center gap-2">
                <EditRoundedIcon color="action" />
                <Typography variant="h6">修改状态与 Tag</Typography>
              </Box>
              <Typography variant="subtitle2" className="mb-2">状态快捷选择</Typography>
              <Box className="mb-5 flex flex-wrap gap-2" role="group" aria-label="状态快捷选择">
                {SITE_STATUS_OPTIONS.map((option) => (
                  <Tooltip key={option.value} title={option.label === option.value ? '' : option.label}>
                    <Chip
                      label={option.value}
                      color={statusInput === option.value ? 'primary' : 'default'}
                      variant={statusInput === option.value ? 'filled' : 'outlined'}
                      onClick={() => setStatusInput(option.value)}
                      disabled={saving}
                      clickable
                    />
                  </Tooltip>
                ))}
              </Box>

              <Typography variant="subtitle2" className="mb-1">Tag 快捷选择</Typography>
              <Typography variant="caption" color="text.secondary" className="mb-3 block">
                go = 使用默认跳转页（go.html）；其余为网站分类。鼠标悬停可看原始值。
              </Typography>
              <Box className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Tag 快捷选择">
                {TAG_OPTIONS.map((option) => {
                  const selected = normalizeTags(tagInput).split(',').includes(option.value)
                  return (
                    <Tooltip key={option.value} title={option.value}>
                      <Chip
                        label={option.label}
                        color={selected ? 'secondary' : 'default'}
                        variant={selected ? 'filled' : 'outlined'}
                        onClick={() => toggleQuickTag(option.value)}
                        disabled={saving}
                        clickable
                      />
                    </Tooltip>
                  )
                })}
              </Box>
              <TextField
                fullWidth
                label="Tag"
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                disabled={saving}
                helperText={
                  '多个 Tag 用英文逗号分隔，空白与重复项会自动清理。当前：' +
                  (normalizeTags(tagInput)
                    ? normalizeTags(tagInput)
                        .split(',')
                        .map((tag) => tagLabel(tag) + '（' + tag + '）')
                        .join('、')
                    : '（空）')
                }
                placeholder="go,blog,tech,normal,site,life,hybrid"
                onKeyDown={(event) => {
                  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') saveInspection()
                }}
              />
              <Box className="mt-3 flex flex-wrap items-center gap-3">
                <Button variant="contained" onClick={saveInspection} disabled={saving || !tagInput.trim()}>
                  {saving ? '保存中…' : '保存修改'}
                </Button>
                <Typography variant="caption" color="text.secondary">
                  快捷键：Ctrl/⌘ + Enter
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      <Snackbar open={toast.open} autoHideDuration={3200} onClose={() => setToast((value) => ({ ...value, open: false }))}>
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((value) => ({ ...value, open: false }))}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}

export default CheckPage
