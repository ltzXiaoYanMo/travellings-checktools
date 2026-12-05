import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Tooltip, Typography } from '@mui/material'
import GavelRoundedIcon from '@mui/icons-material/GavelRounded'
import { useState } from 'react'
import AppealForm from './AppealForm'

// 申诉徽章：站点已有「反馈」Issue 时显示状态并链接到 GitHub（内容不公开，只给状态与链接）；
// 没有申诉时提供「发起申诉」入口——打开站内申诉表单（预填站点），提交后由后端直建 Issue 并发票据。
// ready=false 表示申诉缓存还没加载完，此时不渲染，避免先闪一下「发起申诉」再变成徽章。
function AppealBadge({ appeal, site, ready = true }) {
  const [formOpen, setFormOpen] = useState(false)

  if (!site?.url) return null

  if (appeal) {
    const open = appeal.state === 'open'
    return (
      <Tooltip title={`GitHub Issue #${appeal.issueNumber}（${open ? '处理中' : '已关闭'}），点击查看`}>
        <Chip
          size="small"
          component="a"
          href={appeal.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
          clickable
          color={open ? 'warning' : 'default'}
          variant={open ? 'filled' : 'outlined'}
          icon={<GavelRoundedIcon />}
          label={open ? '申诉中' : '申诉已处理'}
        />
      </Tooltip>
    )
  }

  if (!ready) return null

  return (
    <>
      <Tooltip title="在本站填写申诉表单，提交后生成 GitHub Issue 票据">
        <Button
          size="small"
          variant="outlined"
          onClick={() => setFormOpen(true)}
          startIcon={<GavelRoundedIcon />}
        >
          发起申诉
        </Button>
      </Tooltip>
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>发起申诉</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" className="mb-4">
            {site?.name || ''}（{site?.url}）
          </Typography>
          <AppealForm initialUrl={site?.url || ''} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFormOpen(false)}>关闭</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default AppealBadge