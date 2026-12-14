import { getAddress } from './addresses'
import { SCENARIOS } from './scenarios'
import type { DiagnoseOptions, DiagnosisResult } from './types'

export class DiagnoseError extends Error {
  constructor(
    public code: 'NOT_FOUND' | 'OUT_OF_BETA' | 'NETWORK' | 'TIMEOUT' | 'AI' | 'FORBIDDEN',
    message: string,
  ) {
    super(message)
  }
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Mock 진단. 외부 요청 없이 단계별 지연(기본 1초 × 3단계)을 흉내 낸다.
 * forceAiFailure 가 켜져 있으면 AI 요약을 비워 규칙 결과로 처리하게 한다 (NFR-09 Fallback).
 */
export async function diagnose(addressId: string, options: DiagnoseOptions = {}): Promise<DiagnosisResult> {
  const { forceAiFailure = false, onStep, stepMs = 1000 } = options

  onStep?.(0)
  await wait(stepMs)
  const address = getAddress(addressId)
  if (!address) throw new DiagnoseError('NOT_FOUND', '주소를 찾지 못했어요.')
  if (!address.inBeta || !address.scenario) {
    throw new DiagnoseError('OUT_OF_BETA', '지금은 서울 마포구·성동구·강남구만 진단할 수 있어요.')
  }

  onStep?.(1)
  await wait(stepMs)
  const base = SCENARIOS[address.scenario]

  onStep?.(2)
  await wait(stepMs)

  // 깊은 복사로 Mock 원본이 화면에서 바뀌지 않게 한다
  const result: DiagnosisResult = structuredClone({ ...base, addressId })
  if (forceAiFailure) {
    result.aiSummary = null
    result.scenario = 'S3_AI_FAIL'
  }
  if (address.registryFails) {
    for (const item of result.riskItems) if (item.sourceIds.includes('registry')) item.loadFailed = true
  }
  return result
}

/**
 * 못 불러온 리스크 항목을 다시 불러온다 (Mock: 0.8초 뒤 항상 성공).
 * 반환값은 원래 시나리오의 그 항목 (loadFailed 없음).
 */
export async function reloadRiskItem(addressId: string, itemId: string, delayMs = 800) {
  await wait(delayMs)
  const address = getAddress(addressId)
  const item = address?.scenario ? SCENARIOS[address.scenario].riskItems.find((r) => r.id === itemId) : undefined
  if (!item) throw new DiagnoseError('NOT_FOUND', '항목을 찾지 못했어요.')
  return structuredClone(item)
}
