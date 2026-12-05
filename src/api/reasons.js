// 申诉表单与倒查「删除原因」共用同一组选项（需求指定复用）。
// 独立成文件：nonRunRemovals.js 是规则修订专题文件，专题结束会整体删除，
// 申诉模块不能依赖它；改选项时倒查与申诉两处一起生效。
export const REMOVAL_REASONS = ['域名易主', '网站不可访问', 'AI内容过多', '无法找到「开往」外链', '其他']
export const OTHER_REASON = '其他'