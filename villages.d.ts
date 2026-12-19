export interface Reference {
  readonly zh: string
  readonly mn: string
  readonly original?: string
  readonly attested?: string
  readonly kind: 'OpenStreetMap' | 'Wikidata' | '内蒙古自治区民政厅' | '地方政府蒙古文用例'
  readonly form: '专名参考' | '含通名' | '分场名参考' | '社区名参考'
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
  readonly ime?: false
  readonly imeReason?: string
}
export interface MapReview {
  readonly query: string
  readonly url: string
  readonly checkedOn: string
  readonly published: null
  readonly rank: number
  readonly status: '待复核' | '不采用' | '旗县吻合'
  readonly form?: '含通名' | '专名参考'
  readonly mn: string | null
  readonly original?: string
  readonly county?: string
  readonly note: string
}
export interface CommitteeUsage {
  readonly name: string
  readonly url: string
  readonly published: string | null
  readonly asOf: string | null
  readonly checkedOn: string
  readonly evidence: string
}
export interface NameReview {
  readonly checkedOn: string
  readonly queries: readonly string[]
  readonly urls: readonly string[]
  readonly note: string
  readonly mapQuery: string
  readonly mapNote: string
  readonly mapMn: string | null
}
export interface Village {
  readonly trace28?: NameReview
  readonly mapSearches?: readonly {
    readonly code: string
    readonly placeName: string
    readonly query: string
    readonly result: string
    readonly checkedOn: string
  }[]
  readonly observedCommittees: readonly CommitteeUsage[]
  readonly placeName: string | null
  readonly committeeName: string | null
  readonly nameMethod: '机构名拆分' | '底表原载' | '筹备处拆分' | '未拆出'
  readonly zhEvidence: readonly string[]
  readonly zhCandidates: readonly string[]
  readonly mapReview: MapReview | null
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
export interface VariantHit {
  record: Village
  reason: string
  candidate: boolean
  evidence: null | {
    type: 'variant' | 'town'
    code: string
    historical: string
    town: string
    label: string
    locator: string
    sources: Array<{agency: string, title: string, url: string, published: string | null, checkedOn: string}>
  }
}
export function searchVariants(query: string, options?: {
  near?: boolean, county?: string, mongolianOnly?: boolean
}): VariantHit[]
