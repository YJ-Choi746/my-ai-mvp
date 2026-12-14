import { ActionButton } from '../components/States'
import { IconBuilding, IconDoc, IconPin, IconSearch } from '../components/Icons'

/**
 * 시작 안내 (address-input 요구사항 "시작 안내 화면")
 * Figma Hi-fi D0 스플래시 249:1051 구성. 문구는 매입 기준으로 바꿈 (Figma 는 전·월세 문구).
 * 제외: [건너뛰고 홈으로] (홈은 Change 7), "하루 3회" 한도 문구 (Change 7)
 */
const STEPS = [
  { icon: <IconSearch />, title: '01 원하는 조건 입력', desc: '거래 유형과 건물 유형, 예산을 골라요' },
  { icon: <IconPin />, title: '02 주소 확인', desc: '진단할 건물의 주소를 찾아요' },
  { icon: <IconDoc />, title: '03 진단 확인 후 전문가 상담', desc: '필요할 때만 전문가에게 물어봐요' },
]

export function SplashScreen({ onStart }: { onStart: () => void }) {
  return (
    <main className="splash">
      <p className="app__logo">빌디</p>

      <div className="splash__hero">
        <span className="pill">무료 · 약 3분</span>
        <span className="splash__logo" aria-hidden="true">
          <IconBuilding />
        </span>
        <h1 className="headline splash__title">
          사기 전,
          <br />이 건물부터 확인하세요
        </h1>
        <p className="on-yellow-sub" style={{ margin: 0 }}>
          관심 있는 건물 주소를 입력하면
          <br />
          리스크와 참고 시세를 출처와 함께 보여 드려요.
        </p>
      </div>

      <ol className="card card--on-yellow splash__steps" aria-label="사용 방법">
        {STEPS.map((s) => (
          <li key={s.title} className="splash__step">
            <span className="splash__step-icon">{s.icon}</span>
            <span>
              <strong>{s.title}</strong>
              <span className="caption" style={{ display: 'block' }}>
                {s.desc}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="splash__foot">
        <p className="on-yellow-sub splash__note">
          로그인 없이 무료로 진단해요
          <br />
          진단은 참고 정보예요. 감정평가나 안전을 보장하지 않아요.
        </p>
        <ActionButton onClick={onStart}>3분 무료 진단 받기</ActionButton>
      </div>
    </main>
  )
}
