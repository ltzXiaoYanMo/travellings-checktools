import { Alert, Avatar, Box, Button, Card, CardContent, CircularProgress, Typography } from '@mui/material'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { githubAvatar } from '../utils/avatar'

export function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <Box className="flex min-h-screen items-center justify-center">
        <CircularProgress />
      </Box>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }

  return children
}

// 待审核用户（role = -1）拦截：等待维护组在用户列表中批准，期间不展示任何业务功能。
export function RequireApproved({ children }) {
  const { user, loading, fetchUser, logout } = useAuth()
  const [checking, setChecking] = useState(false)

  if (loading) {
    return (
      <Box className="flex min-h-screen items-center justify-center">
        <CircularProgress />
      </Box>
    )
  }

  if (user?.role !== -1) {
    return children
  }

  const recheck = async () => {
    setChecking(true)
    await fetchUser()
    setChecking(false)
  }

  return (
    <Box className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md rounded-2xl">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <Avatar src={githubAvatar(user?.name || '')} className="h-16 w-16 text-xl" sx={{ bgcolor: '#CEB0A1' }}>
            {(user?.name || 'U').slice(0, 1).toUpperCase()}
          </Avatar>
          <Typography variant="h5" className="font-semibold text-slate-900">
            账号等待审核
          </Typography>
          <Typography color="text.secondary">
            {user?.name}，欢迎加入 Travellings 巡查工具。你的账号目前处于待审核状态，
            需要维护组人员在用户列表中批准后才能使用。批准后点击下方「重新检查」即可进入。
          </Typography>
          <Box className="mt-2 flex gap-2">
            <Button variant="contained" onClick={recheck} disabled={checking}>
              {checking ? '检查中…' : '重新检查'}
            </Button>
            <Button variant="outlined" color="warning" onClick={logout}>
              退出登录
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}

export function RequireAdmin({ children }) {
  const { isAdmin } = useAuth()

  if (!isAdmin) {
    return (
      <Alert severity="warning" className="mt-6">
        当前账号没有管理员权限。
      </Alert>
    )
  }

  return children
}
