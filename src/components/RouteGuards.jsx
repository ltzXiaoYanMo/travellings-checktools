import { Alert, Avatar, Box, Button, Card, CardContent, CircularProgress, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import api, { call, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { githubAvatar } from '../utils/avatar'
import ApplicationForm from './ApplicationForm'

export function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Box className="flex min-h-screen items-center justify-center"><CircularProgress aria-label="正在验证登录状态" /></Box>
  if (!isAuthenticated) return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  return children
}

function applicationFrom(body) {
  return body?.data ?? (body?.msg && typeof body.msg === 'object' ? body.msg : null)
}

export function RequireApproved({ children }) {
  const { user, loading, fetchUser, logout } = useAuth()
  const [application, setApplication] = useState(null)
  const [applicationLoading, setApplicationLoading] = useState(true)
  const [applicationError, setApplicationError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [editing, setEditing] = useState(false)

  const fetchApplication = useCallback(async () => {
    setApplicationLoading(true); setApplicationError('')
    try { const body = await call(api.get('/applications/me')); setApplication(applicationFrom(body)) }
    catch (error) { setApplicationError(errorMessage(error, '申请状态加载失败，请重试')) }
    finally { setApplicationLoading(false) }
  }, [])

  useEffect(() => { if (!loading && user?.role === -1) fetchApplication() }, [loading, user?.role, fetchApplication])
  if (loading) return <Box className="flex min-h-screen items-center justify-center"><CircularProgress aria-label="正在验证账号状态" /></Box>
  if (user?.role !== -1) return children

  const submitApplication = async (values) => {
    setSubmitting(true); setApplicationError('')
    try {
      const body = await call(api.put('/applications/me', values))
      setApplication(applicationFrom(body) || values); setEditing(false)
    } catch (error) { setApplicationError(errorMessage(error, '申请提交失败，请稍后重试')) }
    finally { setSubmitting(false) }
  }
  const recheck = async () => {
    setChecking(true); setApplicationError('')
    const authenticated = await fetchUser()
    if (authenticated && user?.role === -1) await fetchApplication()
    setChecking(false)
  }

  return <Box className="min-h-screen bg-slate-50 px-4 py-6 sm:py-10">
    <Card className="mx-auto w-full max-w-2xl rounded-2xl"><CardContent className="p-5 sm:p-8">
      <Box className="flex flex-col items-center gap-3 text-center">
        <Avatar src={githubAvatar(user?.name || '')} className="h-16 w-16 text-xl" sx={{ bgcolor: '#CEB0A1' }}>{(user?.name || 'U').slice(0, 1).toUpperCase()}</Avatar>
        <Typography variant="h5" component="h1" className="font-semibold text-slate-900">{application ? '申请等待审核' : '加入巡查组'}</Typography>
        <Typography color="text.secondary">{application ? `${user?.name}，申请已提交。维护组查看问卷后会进行审核。` : `${user?.name}，请先填写申请问卷，审核通过后即可使用巡查工具。`}</Typography>
      </Box>
      {applicationLoading ? <Box className="flex justify-center py-12"><CircularProgress aria-label="正在加载申请状态" /></Box>
        : applicationError && !application ? <Alert severity="error" className="mt-5" action={<Button color="inherit" size="small" onClick={fetchApplication}>重试</Button>}>{applicationError}</Alert>
        : application && !editing ? <Box className="mt-6">
            {applicationError ? <Alert severity="error" className="mb-4">{applicationError}</Alert> : null}
            <Alert severity="success">问卷已提交。你可以重新检查审核状态，或在审核前修改问卷。</Alert>
            <Box className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button variant="contained" onClick={recheck} disabled={checking}>{checking ? '检查中…' : '重新检查'}</Button>
              <Button variant="outlined" onClick={() => setEditing(true)}>修改申请</Button>
              <Button variant="text" color="warning" onClick={logout}>退出登录</Button>
            </Box>
          </Box>
        : <>
            {applicationError ? <Alert severity="error" className="mt-5">{applicationError}</Alert> : null}
            <ApplicationForm initialValue={application} onSubmit={submitApplication} submitting={submitting} submitLabel={application ? '保存修改' : '提交申请'} />
            {application ? <Button fullWidth onClick={() => setEditing(false)} disabled={submitting}>取消修改</Button> : null}
            <Button fullWidth color="warning" onClick={logout} disabled={submitting}>退出登录</Button>
          </>}
    </CardContent></Card>
  </Box>
}

export function RequireAdmin({ children }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Alert severity="warning" className="mt-6">当前账号没有管理员权限。</Alert>
  return children
}
