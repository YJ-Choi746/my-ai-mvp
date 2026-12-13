import { useCallback, useRef, useState } from 'react'

/**
 * Active 상태(중복 클릭 방지). 실행 중에는 같은 함수를 다시 실행하지 않는다.
 * React 상태 갱신 전에 두 번째 클릭이 들어와도 막히도록 ref 로 잠근다.
 */
export function useSingleFlight<Args extends unknown[], R>(fn: (...args: Args) => Promise<R>) {
  const lock = useRef(false)
  const [pending, setPending] = useState(false)

  const run = useCallback(
    async (...args: Args): Promise<R | undefined> => {
      if (lock.current) return undefined
      lock.current = true
      setPending(true)
      try {
        return await fn(...args)
      } finally {
        lock.current = false
        setPending(false)
      }
    },
    [fn],
  )

  return [run, pending] as const
}
