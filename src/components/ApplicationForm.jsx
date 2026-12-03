import {
  Alert, Box, Button, FormControl, FormControlLabel, FormHelperText, FormLabel,
  Radio, RadioGroup, TextField
} from '@mui/material'
import { useEffect, useState } from 'react'

export const AGE_OPTIONS = ['12岁以下', '12岁-15岁', '16岁-18岁', '18岁以上']
const EMPTY_FORM = { name: '', ageRange: '', website: '', travellingsMemberId: '', weeklyParticipation: '', hasImportantEventsNextYear: '', contact: '' }

function normalizeApplication(value) {
  if (!value) return EMPTY_FORM
  return {
    name: value.name ?? '',
    ageRange: value.ageRange ?? '', website: value.website ?? '',
    travellingsMemberId: value.travellingsMemberId == null ? '' : String(value.travellingsMemberId),
    weeklyParticipation: value.weeklyParticipation == null ? '' : String(value.weeklyParticipation),
    hasImportantEventsNextYear: typeof value.hasImportantEventsNextYear === 'boolean' ? String(value.hasImportantEventsNextYear) : '',
    contact: value.contact ?? ''
  }
}

function ApplicationForm({ initialValue, onSubmit, submitting = false, submitLabel = '提交申请' }) {
  const [form, setForm] = useState(() => normalizeApplication(initialValue))
  const [errors, setErrors] = useState({})
  useEffect(() => { setForm(normalizeApplication(initialValue)); setErrors({}) }, [initialValue])

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }
  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = '请填写姓名或常用网名'
    if (!AGE_OPTIONS.includes(form.ageRange)) next.ageRange = '请选择年龄段'
    if (form.website.trim()) {
      try { const url = new URL(form.website.trim()); if (!['http:', 'https:'].includes(url.protocol)) next.website = '请输入 http 或 https 网站地址' }
      catch { next.website = '请输入有效的网站地址' }
    }
    if (form.travellingsMemberId && (!/^\d+$/.test(form.travellingsMemberId) || Number(form.travellingsMemberId) <= 0)) next.travellingsMemberId = '成员 ID 必须是正整数'
    const weekly = Number(form.weeklyParticipation)
    if (!Number.isInteger(weekly) || weekly < 1 || weekly > 7) next.weeklyParticipation = '请选择 1 至 7 次'
    if (!form.contact.trim()) next.contact = '请填写联系方式'
    setErrors(next)
    return Object.keys(next).length === 0
  }
  const submit = (event) => {
    event.preventDefault()
    if (!validate()) return
    onSubmit({
      name: form.name.trim(), ageRange: form.ageRange,
      website: form.website.trim() || null, travellingsMemberId: form.travellingsMemberId ? Number(form.travellingsMemberId) : null,
      weeklyParticipation: Number(form.weeklyParticipation), hasImportantEventsNextYear: form.hasImportantEventsNextYear === '' ? null : form.hasImportantEventsNextYear === 'true',
      contact: form.contact.trim()
    })
  }

  return <Box component="form" noValidate onSubmit={submit} className="mt-5 flex flex-col gap-5">
    <Alert severity="info">姓名可以填写常用网名，无需提供真实姓名。标有 * 的项目为必填。</Alert>
    <TextField required fullWidth label="姓名" value={form.name} onChange={update('name')} error={Boolean(errors.name)} helperText={errors.name || '可填写常用网名'} inputProps={{ maxLength: 100 }} />
    <FormControl required error={Boolean(errors.ageRange)}>
      <FormLabel id="application-age-label">年龄段</FormLabel>
      <RadioGroup row aria-labelledby="application-age-label" value={form.ageRange} onChange={update('ageRange')}>
        {AGE_OPTIONS.map((option) => <FormControlLabel key={option} value={option} control={<Radio />} label={option} />)}
      </RadioGroup>
      {errors.ageRange ? <FormHelperText>{errors.ageRange}</FormHelperText> : null}
    </FormControl>
    <TextField fullWidth type="url" label="网站" placeholder="https://example.com" value={form.website} onChange={update('website')} error={Boolean(errors.website)} helperText={errors.website || '选填，你运营或参与的网站'} />
    <TextField fullWidth type="number" label="开往成员 ID" value={form.travellingsMemberId} onChange={update('travellingsMemberId')} error={Boolean(errors.travellingsMemberId)} helperText={errors.travellingsMemberId || '选填，仅填写数字 ID'} inputProps={{ min: 1, step: 1, inputMode: 'numeric' }} />
    <TextField required select fullWidth label="每周预计参与次数" value={form.weeklyParticipation} onChange={update('weeklyParticipation')} error={Boolean(errors.weeklyParticipation)} helperText={errors.weeklyParticipation || '请选择 1 至 7 次'} SelectProps={{ native: true }}>
      <option value="" />
      {[1, 2, 3, 4, 5, 6, 7].map((count) => <option key={count} value={count}>{count} 次</option>)}
    </TextField>
    <FormControl>
      <FormLabel id="application-event-label">未来一年是否有可能影响参与的重要事情（选填）</FormLabel>
      <RadioGroup row aria-labelledby="application-event-label" value={form.hasImportantEventsNextYear} onChange={update('hasImportantEventsNextYear')}>
        <FormControlLabel value="true" control={<Radio />} label="有" /><FormControlLabel value="false" control={<Radio />} label="无" />
      </RadioGroup>
    </FormControl>
    <TextField required fullWidth label="联系方式" placeholder="推荐填写常用邮箱" value={form.contact} onChange={update('contact')} error={Boolean(errors.contact)} helperText={errors.contact || '推荐邮箱，也可填写其他可联系到你的方式'} inputProps={{ maxLength: 200 }} />
    <Button type="submit" size="large" variant="contained" disabled={submitting} sx={{ alignSelf: { sm: 'flex-end' } }}>{submitting ? '提交中…' : submitLabel}</Button>
  </Box>
}
export default ApplicationForm
