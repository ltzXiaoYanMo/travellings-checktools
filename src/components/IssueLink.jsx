import { Button } from '@mui/material'

// 站点在开往仓库里对应的「申请加入」Issue 编号，由上游接口随站点数据返回。
// 没有登记过就显示占位符——不猜、不拼一个可能 404 的地址。
const ISSUE_BASE_URL = 'https://github.com/travellings-link/travellings/issues'

function IssueLink({ issue }) {
  if (!issue) return '—'
  return (
    <Button
      size="small"
      variant="outlined"
      href={`${ISSUE_BASE_URL}/${issue}`}
      target="_blank"
      rel="noreferrer"
      sx={{ whiteSpace: 'nowrap' }}
    >
      #{issue}
    </Button>
  )
}

export default IssueLink
