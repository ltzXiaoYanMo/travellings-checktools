import {
  Alert, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogTitle, Divider, Snackbar,
  Table, TableBody, TableCell, TableHead, TableRow, Typography
} from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import api, { call, errorMessage, listOf } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { githubAvatar } from '../utils/avatar'
import { formatTime } from '../utils/time'

function safeWebsite(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

const detailRows = (application) => [
  ['姓名 / 网名', application?.name],
  ['年龄段', application?.ageRange],
  ['网站', application?.website],
  ['开往成员 ID', application?.travellingsMemberId],
  ['每周参与次数', application?.weeklyParticipation == null ? null : `${application.weeklyParticipation} 次`],
  ['未来一年重要事情', application?.hasImportantEventsNextYear == null ? null : application.hasImportantEventsNextYear ? '有' : '无'],
  ['联系方式', application?.contact]
]

function UsersPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedName, setSelectedName] = useState('')
  const [application, setApplication] = useState(null)
  const [detailEmpty, setDetailEmpty] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [approving, setApproving] = useState('')
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' })

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try { const body = await call(api.get('/users/all')); setUsers(listOf(body)) }
    catch (error) { setToast({ open: true, message: errorMessage(error, '获取用户列表失败'), severity: 'error' }) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchUsers() }, [fetchUsers])

  const closeDetails = () => { if (!approving) { setSelectedName(''); setApplication(null); setDetailEmpty(false); setDetailError('') } }
  const loadApplication = useCallback(async (name) => {
    setSelectedName(name); setApplication(null); setDetailEmpty(false); setDetailError(''); setDetailLoading(true)
    try {
      const body = await call(api.get(`/users/${encodeURIComponent(name)}/application`))
      const details = body?.data ?? (body?.msg && typeof body.msg === 'object' ? body.msg : null)
      // 无问卷是正常业务状态（data:null），不是错误：给普通提示而非红色报错+重试。
      if (details) setApplication(details)
      else setDetailEmpty(true)
    } catch (error) { setDetailError(errorMessage(error, error?.message || '获取申请详情失败')) }
    finally { setDetailLoading(false) }
  }, [])

  const approveUser = useCallback(async () => {
    if (approving || !selectedName || !application) return
    setApproving(selectedName)
    try {
      await call(api.patch(`/users/${encodeURIComponent(selectedName)}/approve`))
      setToast({ open: true, message: `已批准 ${selectedName} 进入巡查组`, severity: 'success' })
      setSelectedName(''); setApplication(null); await fetchUsers()
    } catch (error) { setDetailError(errorMessage(error, '批准失败')) }
    finally { setApproving('') }
  }, [approving, selectedName, application, fetchUsers])

  return <Box className="mx-auto max-w-5xl">
    <Typography variant="h4" component="h1" className="font-semibold text-slate-900">用户列表</Typography>
    <Typography color="text.secondary" className="mt-1">待审用户必须先查看完整问卷，再明确批准。</Typography>
    <Card className="mt-4 rounded-2xl"><CardContent>
      {loading ? <Box className="flex justify-center py-8"><CircularProgress aria-label="正在加载用户列表" /></Box>
        : users.length === 0 ? <Typography color="text.secondary" className="py-8 text-center">暂无用户</Typography>
        : <Box className="overflow-x-auto"><Table size="small" aria-label="用户列表">
            <TableHead><TableRow><TableCell>GitHub 账号</TableCell><TableCell>角色</TableCell><TableCell align="right">巡查计数</TableCell><TableCell>最后登录</TableCell><TableCell align="right">操作</TableCell></TableRow></TableHead>
            <TableBody>{users.map((item) => <TableRow key={item.name} hover selected={item.name === user?.name}>
              <TableCell><Box className="flex items-center gap-2"><Avatar src={githubAvatar(item.name)} className="h-7 w-7 text-xs" sx={{ bgcolor: '#CEB0A1' }}>{item.name.slice(0, 1).toUpperCase()}</Avatar>{item.name}</Box></TableCell>
              <TableCell><Chip size="small" label={item.role === 1 ? '维护组' : item.role === -1 ? '待审核' : '巡查组'} color={item.role === 1 ? 'secondary' : item.role === -1 ? 'warning' : 'default'} /></TableCell>
              <TableCell align="right">{item.count}</TableCell><TableCell className="whitespace-nowrap">{formatTime(item.lastLogin, '从未登录')}</TableCell>
              <TableCell align="right">{item.role === -1 ? <Button size="small" variant="outlined" onClick={() => loadApplication(item.name)}>查看问卷</Button> : null}</TableCell>
            </TableRow>)}</TableBody>
          </Table></Box>}
    </CardContent></Card>

    <Dialog open={Boolean(selectedName)} onClose={closeDetails} fullWidth maxWidth="sm" aria-labelledby="application-dialog-title">
      <DialogTitle id="application-dialog-title">{selectedName} 的巡查组申请</DialogTitle>
      <DialogContent dividers>
        {detailLoading ? <Box className="flex justify-center py-10"><CircularProgress aria-label="正在加载问卷详情" /></Box>
          : detailError ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => loadApplication(selectedName)}>重试</Button>}>{detailError}</Alert>
          : detailEmpty ? <Alert severity="info">无问卷：该用户尚未提交巡查组申请。</Alert>
          : application ? <Box className="flex flex-col gap-3">{detailRows(application).map(([label, value], index) => <Box key={label}>
              {index ? <Divider className="mb-3" /> : null}
              <Typography variant="caption" color="text.secondary">{label}</Typography>
              {label === '网站' && safeWebsite(value) ? <Typography><a href={safeWebsite(value)} target="_blank" rel="noopener noreferrer" className="break-all text-cyan-700 underline">{value}</a></Typography>
                : <Typography className="break-words">{value === null || value === undefined || value === '' ? '未填写' : String(value)}</Typography>}
            </Box>)}</Box> : null}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, p: 2 }}>
        <Button onClick={closeDetails} disabled={Boolean(approving)}>关闭</Button>
        {application && !detailLoading && !detailError ? <Button variant="contained" onClick={approveUser} disabled={Boolean(approving)}>{approving ? '批准中…' : '确认同意加入'}</Button> : null}
      </DialogActions>
    </Dialog>
    <Snackbar open={toast.open} autoHideDuration={2600} onClose={() => setToast((prev) => ({ ...prev, open: false }))}>
      <Alert severity={toast.severity} variant="filled" onClose={() => setToast((prev) => ({ ...prev, open: false }))}>{toast.message}</Alert>
    </Snackbar>
  </Box>
}
export default UsersPage
