import { fireEvent, screen, within } from '@testing-library/react'

/** 오른쪽 위 [시연] 을 펼친 시연용 컨트롤 (접혀 있으면 펼친다) */
export function demo(): HTMLElement {
  const el = screen.getByRole('complementary', { name: '시연용 컨트롤' })
  const toggle = within(el).getByRole('button', { name: '시연 도구' })
  if (toggle.getAttribute('aria-expanded') !== 'true') fireEvent.click(toggle)
  return el
}
