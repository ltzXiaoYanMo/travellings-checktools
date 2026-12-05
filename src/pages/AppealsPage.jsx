import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import SyncRoundedIcon from '@mui/icons-material/SyncRounded'
import { useCallback, useEffect, useState } from 'react'
import { fetchAppeals, sortAppeals, syncAppeals } from '../api/appeals'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { formatTime } from '../utils/time'

// 申诉处理：GitHub 主仓库「反馈」Issue 的同步列表，巡查组与维护组均可见。
// 页内只读＋跳 GitHub 处理（GitHub 是唯一事实源）；维护组可手动触发同步。
function AppealsPage() {
  const { isAdmin } = useAuth()
  const [appeals, setAppeals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAppeals(sortAppeals(await fetchAppeals()))
    } catch (e) {
      setError(errorMessage(e, '申诉列表加载失败'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleSync() {
    setSyncing(true)
    setNotice('')
    setError('')
    try {
      const data = await syncAppeals()
      setNotice(`同步完成，共 ${data.synced} 条申诉 Issue。`)
      await load()
    } catch (e) {
      setError(errorMessage(e, 'GitHub 同步失败，请稍后重试'))
    } finally {
      setSyncing(false)
    }
  }

  return (
    <Box className="flex flex-col gap-4">
      <Box className="flex flex-wrap items-center gap-3">
        <Box className="mr-auto">
          <Typography variant="h5" className="font-semibold text-slate-900">
            申诉处理
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            同步自 GitHub 主仓库带「反馈」标签的 Issue；处理与回复请跳转 GitHub，本页只展示状态。
          </Typography>
        </Box>
        {isAdmin ? (
          <Button
            variant="outlined"
            onClick={handleSync}
            disabled={syncing}
            startIcon={syncing ? <CircularProgress size={16} color="inherit" /> : <SyncRoundedIcon />}
          >
            立即同步
          </Button>
        ) : null}
      </Box>

      {notice ? <Alert severity="success">{notice}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      {loading ? (
        <Box className="flex justify-center py-10">
          <CircularProgress />
        </Box>
      ) : appeals.length === 0 ? (
        <Paper className="rounded-2xl p-8 text-center">
          <Typography color="text.secondary">暂无申诉 Issue。</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} className="rounded-2xl">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Issue</TableCell>
                <TableCell>域名</TableCell>
                <TableCell>状态</TableCell>
                <TableCell>GitHub 更新时间</TableCell>
                <TableCell align="right">操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {appeals.map((appeal) => {
                const open = appeal.state === 'open'
                return (
                  <TableRow key={appeal.issueNumber} hover>
                    <TableCell>
                      <Link href={appeal.htmlUrl} target="_blank" rel="noopener noreferrer" underline="hover">
                        #{appeal.issueNumber}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Box className="flex flex-wrap gap-1">
                        {(appeal.domains || []).map((domain) => (
                          <Chip key={domain} size="small" variant="outlined" label={domain} />
                        ))}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={open ? 'warning' : 'default'}
                        variant={open ? 'filled' : 'outlined'}
                        label={open ? '申诉中' : '申诉已处理'}
                      />
                    </TableCell>
                    <TableCell>{formatTime(appeal.githubUpdatedAt)}</TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        component="a"
                        href={appeal.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        startIcon={<OpenInNewRoundedIcon />}
                      >
                        去 GitHub 处理
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  )
}

export default AppealsPage