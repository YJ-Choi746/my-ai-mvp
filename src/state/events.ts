/**
 * 앱 안 이벤트 기록 (design 결정 5). 메모리에만 두고 외부로 보내지 않는다.
 * 나중에 분석 도구로 바꿀 때는 trackEvent 하나만 고치면 된다.
 */

export interface TrackedEvent {
  name: string
  props: Record<string, string>
  at: string
}

let events: TrackedEvent[] = []
const listeners = new Set<() => void>()

export function trackEvent(name: string, props: Record<string, string> = {}): void {
  events = [...events, { name, props, at: new Date().toISOString() }]
  listeners.forEach((l) => l())
}

export function getEvents(): readonly TrackedEvent[] {
  return events
}

export function subscribeEvents(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 테스트용 */
export function resetEvents(): void {
  events = []
  listeners.forEach((l) => l())
}
