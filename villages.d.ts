export interface Reference {
  readonly zh: string
  readonly mn: string
  readonly original?: string
  readonly kind: 'OpenStreetMap' | 'Wikidata' | '内蒙古自治区民政厅'
  readonly form: '专名参考' | '含通名'
  readonly url: string
  readonly field: string
  readonly town: string
  readonly townUrl?: string
  readonly townRevision?: number
  readonly revision?: number
  readonly modifiedAt?: string
  readonly published?: string
  readonly retrieved?: string
  readonly note?: string
  readonly encoding?: string
  readonly pageSha256?: string
}
export interface Village {
  readonly code: string
  readonly name: string
  readonly kind: '嘎查' | '居委会' | '村委会'
  readonly town: string
  readonly county: string
  readonly prefecture: string
  readonly townMatch: '同名同码' | '同名异码' | '未匹配'
  readonly townCandidateCode: string | null
  readonly mnReference: Reference | null
}
export const asOf: string
export const records: readonly Village[]
export function get(code: string | number): Village | undefined
export function search(query: string): Village[]
