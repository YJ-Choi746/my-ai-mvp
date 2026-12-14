/**
 * 설정 (Figma D1-4 설정 249:2005)
 * 로그인 전에는 프로필 자리에서 로그인할 수 있다. 로그아웃 말고는 아직 "준비 중이에요".
 */
const SECTIONS: { title: string; items: string[] }[] = [
  { title: '설정', items: ['알림', '로그아웃', '회원탈퇴'] },
  { title: '서비스', items: ['신청 내역', '1:1 문의', '공지사항'] },
  { title: '정보', items: ['이용약관', 'Q&A', '사용법'] },
]

export function SettingsScreen({
  account,
  bookings,
  onLogin,
  onLogout,
  onSoon,
}: {
  account: { email: string } | null
  /** 신청 내역 (상담 예약) 요약 문구 */
  bookings: string[]
  onLogin: () => void
  onLogout: () => void
  onSoon: () => void
}) {
  const name = account ? account.email.split('@')[0] : '로그인해 주세요'
  return (
    <>
      <header className="app__top settings__top">
        <h1 className="headline">설정</h1>
        <div className="profile">
          <span className="profile__avatar" aria-hidden="true" />
          <div>
            <p className="profile__name">{name}</p>
            <button type="button" className="profile__link" onClick={account ? onSoon : onLogin}>
              {account ? '프로필 수정' : '로그인 · 회원가입'} ›
            </button>
          </div>
        </div>
      </header>
      <main className="app__sheet settings__sheet">
        {SECTIONS.map((s) => (
          <section key={s.title} className="settings__group" aria-labelledby={`set-${s.title}`}>
            <h2 id={`set-${s.title}`} className="settings__title">
              {s.title}
            </h2>
            <ul className="settings__items">
              {s.items
                .filter((it) => account || (it !== '로그아웃' && it !== '회원탈퇴'))
                .map((it) => (
                  <li key={it}>
                    <button
                      type="button"
                      className="settings__item"
                      onClick={it === '로그아웃' ? onLogout : it === '신청 내역' && bookings.length ? undefined : onSoon}
                    >
                      <span>
                        {it}
                        {it === '신청 내역' && bookings.length > 0 && ` · ${bookings.length}건`}
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
            </ul>
            {s.title === '서비스' && bookings.length > 0 && (
              <ul className="settings__bookings" aria-label="상담 예약 내역">
                {bookings.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>
    </>
  )
}
