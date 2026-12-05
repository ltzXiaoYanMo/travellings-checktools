import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField
} from '@mui/material'
import GavelRoundedIcon from '@mui/icons-material/GavelRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import { useId, useState } from 'react'
import { submitAppeal } from '../api/appeals'
import { errorMessage } from '../api/client'
import { OTHER_REASON, REMOVAL_REASONS } from '../api/reasons'

// 公开申诉表单：登录页模块与站点行「发起申诉」弹窗共用。
// 提交后后端直建 GitHub「反馈」Issue，这里展示票据（编号+链接）；处理进展只在 GitHub 跟进。
// onSuccess(ticket) 供父组件即时刷新申诉缓存（徽章状态），登录页无缓存可不传。
function AppealForm({ initialUrl = '', onSuccess }) {
  const reasonLabelId = useId()
  const [url, setUrl] = useState(initialUrl)
  const [reason, setReason] = useState(REMOVAL_REASONS[0])
  const [detail, setDetail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [ticket, setTicket] = useState(null)

  const needsDetail = reason === OTHER_REASON

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    setError('')
    if (!url.trim()) {
      setError('请填写站点地址')
      return
    }
    if (needsDetail && !detail.trim()) {
      setError('选择「其他」时必须写明具体原因')
      return
    }
    setSubmitting(true)
    try {
      const created = await submitAppeal({ url: url.trim(), reason, detail: detail.trim() })
      setTicket(created)
      onSuccess?.(created)
    } catch (e) {
      setError(errorMessage(e, '申诉提交失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setTicket(null)
    setUrl(initialUrl)
    setDetail('')
    setError('')
  }

  if (ticket) {
    return (
      <Box className="flex flex-col gap-3">
        <Alert severity="success">
          申诉已提交，票据 #{ticket.issueNumber}。维护组会在 GitHub 跟进处理，进展请查看 Issue。
        </Alert>
        <Button
          component="a"
          href={ticket.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<OpenInNewRoundedIcon />}
        >
          查看 GitHub Issue
        </Button>
        <Button variant="text" onClick={reset}>
          再提交一条
        </Button>
      </Box>
    )
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        fullWidth
        size="small"
        label="站点地址"
        required
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        helperText="被巡查判定异常的站点域名或链接，如 https://example.com"
      />
      <FormControl fullWidth size="small">
        <InputLabel id={reasonLabelId}>申诉原因</InputLabel>
        <Select
          labelId={reasonLabelId}
          label="申诉原因"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        >
          {REMOVAL_REASONS.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        fullWidth
        size="small"
        multiline
        minRows={2}
        label={needsDetail ? '具体原因（必填）' : '补充说明（选填）'}
        required={needsDetail}
        value={detail}
        onChange={(event) => setDetail(event.target.value)}
        helperText={needsDetail ? '选择「其他」时必须说明具体原因。' : '可留空；建议说明站点当前实际情况。'}
      />
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Button
        type="submit"
        variant="contained"
        disabled={submitting}
        startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <GavelRoundedIcon />}
      >
        提交申诉
      </Button>
    </Box>
  )
}

export default AppealForm