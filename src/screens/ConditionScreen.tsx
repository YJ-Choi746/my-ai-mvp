import { useState } from 'react'
import { ChipGroup, Notice, SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import type { BuildingType, DealType } from '../mocks/types'
import { isConditionReady, useDemo } from '../state/DemoContext'

/**
 * 조건 선택 (address-input 요구사항 "진단 조건 선택", "전세·월세는 준비 중 안내")
 * Figma Hi-fi D0-1 조건 입력 249:1318 구성. 건물 유형은 매입 기준(꼬마빌딩·상가건물·업무용)으로 바꿈.
 * 제외: 관심 지역·방 개수·층수·보증금 (매입 진단에 필요 없는 전·월세 항목)
 */
const DEAL_TYPES: readonly DealType[] = ['매매', '전세', '월세']
const BUILDING_TYPES: readonly BuildingType[] = ['꼬마빌딩', '상가건물', '업무용']
export const BUDGET = { min: 5, max: 100, step: 1 } as const

export const LEASE_NOTICE = '전세·월세 계약 진단은 곧 열려요. 지금은 매매(매입) 진단만 할 수 있어요.'

export function ConditionScreen({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { draft, setDraft } = useDemo()
  const [leaseNotice, setLeaseNotice] = useState(false)

  const selectDeal = (v: DealType) => {
    if (v === '매매') {
      setLeaseNotice(false)
      setDraft({ dealType: '매매' })
    } else {
      // 선택은 바꾸지 않고 안내만 (사용자 결정 12/14: M1 은 매매만)
      setLeaseNotice(true)
    }
  }

  return (
    <SheetScreen
      title="원하는 조건 입력"
      subtitle="선택한 조건은 다음 단계에서도 바꿀 수 있어요."
      onBack={onBack}
      footer={
        <ActionButton disabled={!isConditionReady(draft)} onClick={onNext}>
          다음
        </ActionButton>
      }
    >
      <ChipGroup label="거래 유형" options={DEAL_TYPES} value={draft.dealType} onSelect={selectDeal} />
      {leaseNotice && <Notice>{LEASE_NOTICE}</Notice>}

      <ChipGroup
        label="건물 유형"
        options={BUILDING_TYPES}
        value={draft.buildingType}
        onSelect={(v) => setDraft({ buildingType: v })}
      />

      <div className="field">
        <div className="field__row">
          <label className="field__label" htmlFor="budget">
            예산 (최대 매입가)
          </label>
          <strong aria-live="polite">최대 {draft.budgetEok}억 원</strong>
        </div>
        <input
          id="budget"
          className="range"
          type="range"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={draft.budgetEok}
          aria-valuetext={`최대 ${draft.budgetEok}억 원`}
          onChange={(e) => setDraft({ budgetEok: Number(e.target.value) })}
          style={{ '--fill': `${((draft.budgetEok - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100}%` } as React.CSSProperties}
        />
        <div className="range__ticks caption" aria-hidden="true">
          <span>{BUDGET.min}억</span>
          <span>{BUDGET.max}억 이상</span>
        </div>
      </div>
    </SheetScreen>
  )
}
