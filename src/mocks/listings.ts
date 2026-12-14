import { ADDRESSES } from './addresses'
import type { Address } from './types'

/**
 * 매물 상세 (Figma 매물 상세 카드) — 시연용으로 지어낸 값. 실제 매물·시세가 아니다.
 */
export interface ListingInfo {
  kind: string
  age: string
  floors: string
  area: string
  parking: string
  floor: string
  fee: string
  elevator: string
  price: string
  lastDeal: string
  building: string
  school: string
  transit: string
}

const INFO: Record<string, ListingInfo> = {
  A1: { kind: '꼬마빌딩', age: '12년차(2014.03)', floors: '5층', area: '62평', parking: '주차 2대', floor: '전체 5층', fee: '관리비 없음', elevator: '엘리베이터', price: '42억 (2026.11.20)', lastDeal: '최근 매매 36억 5000만 (2021.06.11)', building: '용적률 248% / 건폐율 58%', school: '서교초등학교, 홍익중학교', transit: '역에서 도보 6분' },
  A2: { kind: '오피스텔', age: '5년차(2021.12)', floors: '3/10층', area: '18평', parking: '주차 가능', floor: '저층 / 3층', fee: '관리비 30만원', elevator: '엘리베이터', price: '15억 5000만 (2026.12.08)', lastDeal: '최근 매매 10억 5000만 (2020.03.21)', building: '용적률 649% / 건폐율 59%', school: '논현초등학교, 언북중학교', transit: '역에서 도보 5분' },
  A3: { kind: '공방·근린생활', age: '28년차(1998.07)', floors: '3층', area: '41평', parking: '주차 불가', floor: '전체 3층', fee: '관리비 없음', elevator: '엘리베이터 없음', price: '24억 (2026.10.02)', lastDeal: '최근 거래 정보 부족', building: '용적률 182% / 건폐율 55%', school: '성수초등학교, 경일중학교', transit: '역에서 도보 8분' },
  A4: { kind: '상가', age: '19년차(2007.05)', floors: '1/4층', area: '26평', parking: '주차 1대', floor: '1층', fee: '관리비 12만원', elevator: '엘리베이터 없음', price: '9억 8000만 (2026.09.14)', lastDeal: '최근 거래 정보 부족', building: '용적률 210% / 건폐율 57%', school: '망원초등학교, 성산중학교', transit: '역에서 도보 4분' },
  A5: { kind: '오피스', age: '9년차(2017.02)', floors: '7/15층', area: '35평', parking: '주차 가능', floor: '중층 / 7층', fee: '관리비 45만원', elevator: '엘리베이터', price: '31억 (2026.11.03)', lastDeal: '최근 매매 27억 (2022.08.19)', building: '용적률 780% / 건폐율 52%', school: '신사초등학교, 신구중학교', transit: '역에서 도보 3분' },
}

export const LISTINGS = ADDRESSES.filter((a) => a.inBeta && INFO[a.id])
export const getListingInfo = (id: string): ListingInfo | undefined => INFO[id]

/** 데이터 부족일 때 보여 줄 다른 매물 3개 (지금 주소 빼고, 데이터가 충분한 매물 먼저) */
export function suggestListings(currentId: string, n = 3): Address[] {
  const others = LISTINGS.filter((a) => a.id !== currentId)
  const rank = (a: Address) => (a.scenario === 'S2_SHORTAGE' ? 1 : 0)
  return [...others].sort((x, y) => rank(x) - rank(y)).slice(0, n)
}
