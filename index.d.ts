export interface Division {
  readonly code: string
  readonly name: string
  readonly mn: string
  readonly parentCode: string | null
  readonly level: '省级' | '地级' | '县级' | '乡级'
  readonly type: string
  readonly prefecture: string
  readonly county: string
  readonly status: '名录及门户' | '政务用例' | '整理选用' | '人工确认'
}
export const records: readonly Division[]
export const version: string
export const asOf: string
export function get(code: string | number): Division | undefined
export function children(code: string | number): Division[]
export function path(code: string | number): Division[]
export function search(query: string, parentCode?: string | number): Division[]
