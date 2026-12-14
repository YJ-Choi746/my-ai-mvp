import { useState } from 'react'
import { SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import type { QuestionType, Unknown } from '../mocks/types'

/**
 * 리포트 '이 진단이 모르는 것' → [전문가 상담 예약] → 상담 분야 3개 중 고르기 → 상담 예약 화면.
 * 분야는 질문 화면의 유형 3종(데이터 · 가격·거래 · 세금·법률)과 같다. 유료 전문가 상담이다.
 */
export const CONSULT_TYPES: { type: QuestionType; desc: string }[] = [
  { type: '데이터', desc: '공개 자료에 없는 건물 정보(임차인·하자 등)를 함께 확인해요' },
  { type: '가격·거래', desc: '시세 범위와 비교 거래, 계약 조건을 점검해요' },
  { type: '세금·법률', desc: '취득세·보유세, 권리관계와 특약을 점검해요' },
]

export function ConsultTypeScreen({
  unknowns,
  onBack,
  onNext,
}: {
  unknowns: Unknown[]
  onBack: () => void
  onNext: (type: QuestionType) => void
}) {
  const [type, setType] = useState<QuestionType | null>(null)
  const count = (t: QuestionType) => unknowns.filter((u) => u.suggestedType === t).length

  return (
    <SheetScreen
      title="전문가 상담 예약"
      subtitle="이 진단이 모르는 것을 전문가와 확인해요"
      onBack={onBack}
      footer={
        <ActionButton disabled={!type} onClick={() => type && onNext(type)}>
          다음 · 예약하기
        </ActionButton>
      }
    >
      <fieldset className="field consult-type">
        <legend className="field__label">어떤 상담이 필요하세요?</legend>
        <div className="type-list">
          {CONSULT_TYPES.map((t) => (
            <button
              key={t.type}
              type="button"
              className="type-option"
              aria-pressed={type === t.type}
              onClick={() => setType(t.type)}
            >
              <strong>
                {t.type}
                {count(t.type) > 0 && <span className="type-option__count"> · 관련 항목 {count(t.type)}개</span>}
              </strong>
              <span className="text-secondary">{t.desc}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <p className="caption" style={{ margin: 0, textAlign: 'center' }}>
        고른 분야와 관련 항목은 예약의 추가 질문에 미리 적어 둘게요. 상담 금액은 다음 화면에서 골라요.
      </p>
    </SheetScreen>
  )
}
