import type { LoadFailCode } from '../screens/ErrorScreen'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { SAMPLE_DRAFT, getAddress } from '../mocks/addresses'
import type { BuildingType, DealType } from '../mocks/types'

/** 진단 조건 입력값. 화면(address-input)이 채우고, [예시 데이터 채우기] 도 채운다 */
export interface Draft {
  dealType: DealType
  buildingType: BuildingType | null
  budgetEok: number
  addressId: string | null
}

export const EMPTY_DRAFT: Draft = {
  dealType: '매매',
  buildingType: null,
  budgetEok: 30,
  addressId: null,
}

interface DemoState {
  draft: Draft
  setDraft: (next: Partial<Draft>) => void
  resetDraft: () => void
  /** [예시 데이터 채우기] — 시나리오 ① 값 */
  fillSample: () => void
  /** [오류 Fallback 체험] — 켜져 있는 동안 진단은 AI 설명 실패로 처리 */
  failNext: boolean
  setFailNext: (on: boolean) => void
  /** [진단 로딩 실패 체험] — 다음 진단 1번을 이 종류로 실패시킨다 (null = 끔) */
  loadFail: LoadFailCode | null
  setLoadFail: (c: LoadFailCode | null) => void
}

const Ctx = createContext<DemoState | null>(null)

export function DemoProvider({ children, onSampleFilled }: { children: ReactNode; onSampleFilled?: () => void }) {
  const [draft, setDraftState] = useState<Draft>(EMPTY_DRAFT)
  const [failNext, setFailNext] = useState(false)
  const [loadFail, setLoadFail] = useState<LoadFailCode | null>(null)

  const setDraft = useCallback((next: Partial<Draft>) => setDraftState((d) => ({ ...d, ...next })), [])
  const resetDraft = useCallback(() => setDraftState(EMPTY_DRAFT), [])
  const fillSample = useCallback(() => {
    setDraftState({ ...SAMPLE_DRAFT })
    onSampleFilled?.()
  }, [onSampleFilled])

  const value = useMemo(
    () => ({ draft, setDraft, resetDraft, fillSample, failNext, setFailNext, loadFail, setLoadFail }),
    [draft, setDraft, resetDraft, fillSample, failNext, loadFail],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDemo(): DemoState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useDemo 는 DemoProvider 안에서만 쓸 수 있어요')
  return v
}

/** 진단을 시작할 수 있는 조건: 매매 + 건물 유형 + 베타 지역 안의 주소를 목록에서 선택 */
export function isDraftReady(d: Draft): boolean {
  return isConditionReady(d) && d.addressId !== null && getAddress(d.addressId)?.inBeta === true
}

/** 조건 선택 화면의 [다음] 활성 조건: 거래 유형(매매) + 건물 유형 */
export function isConditionReady(d: Draft): boolean {
  return d.dealType === '매매' && d.buildingType !== null
}
