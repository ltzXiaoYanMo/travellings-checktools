import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import api, { call, errorMessage, listOf } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { githubAvatar } from '../utils/avatar'
import { formatTime } from '../utils/time'

// 开发提示仅输出到控制台（DevTools 可见），页面不再展示。
// 随机接口固定请求 tag=go，并在前端再次校验 go 是完整标签，避免匹配到包含相同字符的其他 Tag。
console.info(
  '[UsersPage] 成员首次使用 GitHub 登录后会自动出现在这里，默认为待审核（role=-1）；' +
    '维护组在此页批准后成为巡查组（role=0），升级维护组（role=1）仍需改库。'
)

function UsersPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [approving, setApproving] = useState('')
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' })

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const body = await call(api.get('/users/all'))
      setUsers(listOf(body))
    } catch (error) {
      setToast({ open: true, message: errorMessage(error, '获取用户列表失败'), severity: 'error' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const approveUser = useCallback(
    async (name) => {
      if (approving) return
      setApproving(name)
      try {
        await call(api.patch(`/users/${encodeURIComponent(name)}/approve`))
        setToast({ open: true, message: `已批准 ${name} 进入巡查组`, severity: 'success' })
        await fetchUsers()
      } catch (error) {
        setToast({ open: true, message: errorMessage(error, '批准失败'), severity: 'error' })
      } finally {
        setApproving('')
      }
    },
    [approving, fetchUsers]
  )

  return (
    <Box className="mx-auto max-w-5xl">
      <Typography variant="h4" className="font-semibold text-slate-900">
        用户列表
      </Typography>

      <Card className="mt-4 rounded-2xl">
        <CardContent>
          {loading ? (
            <Box className="flex justify-center py-8">
              <CircularProgress />
            </Box>
          ) : users.length === 0 ? (
            <Typography color="text.secondary" className="py-8 text-center">
              暂无用户
            </Typography>
          ) : (
            <Box className="overflow-x-auto">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>GitHub 账号</TableCell>
                    <TableCell>角色</TableCell>
                    <TableCell align="right">巡查计数</TableCell>
                    <TableCell>最后登录</TableCell>
                    <TableCell align="right">操作</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((item) => (
                    <TableRow key={item.name} hover selected={item.name === user?.name}>
                      <TableCell>
                        <Box className="flex items-center gap-2">
                          <Avatar src={githubAvatar(item.name)} className="h-7 w-7 text-xs" sx={{ bgcolor: '#CEB0A1' }}>
                            {item.name.slice(0, 1).toUpperCase()}
                          </Avatar>
                          {item.name}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.role === 1 ? '维护组' : item.role === -1 ? '待审核' : '巡查组'}
                          color={item.role === 1 ? 'secondary' : item.role === -1 ? 'warning' : 'default'}
                        />
                      </TableCell>
                      <TableCell align="right">{item.count}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatTime(item.lastLogin, '从未登录')}</TableCell>
                      <TableCell align="right">
                        {item.role === -1 ? (
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={approving === item.name}
                            onClick={() => approveUser(item.name)}
                          >
                            {approving === item.name ? '批准中…' : '同意'}
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>

      <Snackbar open={toast.open} autoHideDuration={2600} onClose={() => setToast((prev) => ({ ...prev, open: false }))}>
        <Alert severity={toast.severity} variant="filled" onClose={() => setToast((prev) => ({ ...prev, open: false }))}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}

export default UsersPage
