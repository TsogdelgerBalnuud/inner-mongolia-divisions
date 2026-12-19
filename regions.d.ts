export type Scope = 'admin' | 'history'
export interface Region {
  readonly scope: Scope
  readonly code: string
  readonly parentCode: string | null
  readonly asOf: string
  readonly depth: number
  readonly level: string
  readonly name: string
  readonly mn: string | null
  readonly form: '项目选用' | '含通名' | '专名参考' | null
}
export interface Selection {
  scope: Scope
  asOf: string
  path: Region[]
  match: Region
  complete: boolean
}
export const version: string
export function parseAddress(value: string, scope?: Scope | 'auto'): {
  input: string
  status: 'matched' | 'ambiguous' | 'conflict' | 'unmatched'
  recognized: string
  detail: string
  match: Region | null
  candidates: Region[]
  path: Region[]
}
export function path(code: string, scope?: Scope): Region[]
export function children(code: string | null, scope?: Scope): readonly Region[]
export function lookup(query: string, limit?: number): {row: Region, pinyin: string, initials: string}[]
export function mountPicker(container: HTMLElement, options?: {
  scope?: Scope
  code?: string
  onChange?: (selection: Selection) => void
}): {
  value(): Selection
  set(code: string, notify?: boolean): void
  reset(): void
  destroy(): void
}
export function parseAddresses(values: readonly string[], scope?: Scope | 'auto'): ReturnType<typeof parseAddress>[]
