/* =====================================================================
   피클 맞고 — 전설의 타짜 형님 20종 + 극한 보스 2종 + 5광 미끼 + 20탄 + 868,352점 쇼케이스
     · 타짜 선공 10종(aiFirst) + 유저 선공 10종(playerFirst) = 20종
     · extreme: 초장기 난공불락 보스 2종(7고·6고) — v2 전수 상태공간 DP 증명(24,241 / 20,051 상태)
     · bait: 5광 미끼 · 고박 대역전 — 유저가 7점에서 스톱하면 승리, 1고를 누르면 고박 파산
     · tans: 타짜의 10대 필승 탄 20종(시즌1 tan-01~10 · 시즌2 tan-11~20) — 각본 유지(lockScript) +
       원본 aiGoPolicy(goCall:'peak')로 타짜가 각본을 끝까지 밟는다. 원본 JSON 의 sourceProof 와
       우리 engine.js 전수 DFS 실측 engineProof 를 함께 저장한다(실측상 유저 승 0 = verdict '필승').
     · 각 항목은 50장(보너스 쌍피 포함)을 그대로 깔아 둔 패 — 무작위 배분 없음
       floor 8장 · 손패 10+10장 · 더미 22장, drawOrder 순서대로 deck.pop()
       (바닥에 한 달 세 장이면 엔진이 초기 뻑 더미로 옮긴다 — 쇼케이스는 9·10월 3장 묶음 뻑 2개)
     · aiPlan: 타짜가 차례마다 두는 수순(card/bomb/nade/shake/pass · call_go = 그 차례 뒤 고)
         play_bonuses 먼저 → shake(있으면) → 본수, flip_pick 은 뒤집은 패가 바닥 두 장과 맞았을 때 가져올 패
     · showcase: 868,352점 엔진 합법 리플레이 36단계(초기 바닥 뻑 2개 · T9 유저 1고 → T10 자동 스톱 미발동)
   원본: pickle-matgo-tazza-20modes-*.json · pickle-matgo-extreme-specials-v2-*.json
   ===================================================================== */
(function (root) {
  'use strict';
  var DATA = {
 "aiFirst": [
  {
   "no": 1,
   "stage": 1,
   "variant": "aiFirst",
   "id": "ai-01-5gwang-blitz",
   "title": "초속 5광 독식",
   "tier": "1단계 · 입문 타짜 (3턴 컷)",
   "first": "ai",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "3턴 만에 5광(15점) 완성 + 광박 확정",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m06-01",
    "m07-01"
   ],
   "handAi": [
    "m01-03",
    "m08-03",
    "m12-04",
    "m01-02",
    "m03-02",
    "m03-04",
    "m08-02",
    "m11-02",
    "m11-04",
    "m12-02"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-02",
    "m06-03",
    "m07-02",
    "m07-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m02-04",
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-04",
    "m07-04",
    "m08-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m10-02",
    "m10-03",
    "m10-04",
    "m12-03",
    "m01-04",
    "m10-01",
    "m11-03",
    "m09-02",
    "m03-03"
   ],
   "drawOrder": [
    "m03-03",
    "m09-02",
    "m11-03",
    "m10-01",
    "m01-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m08-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 48,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     2
    ],
    "goCount": 0,
    "aiBaseMin": 15,
    "aiBaseMax": 15,
    "aiFinalPtsMin": 30,
    "aiFinalPtsMax": 30,
    "aiFinalPtsMaxZeroPiPibak": 30,
    "minAmountAtStake100": 3000,
    "maxAmountAtStake100": 3000
   },
   "boss": false
  },
  {
   "no": 2,
   "stage": 2,
   "variant": "aiFirst",
   "id": "ai-02-godori-hongdan-bomb",
   "title": "고도리·홍단·삼광 폭탄",
   "tier": "1단계 · 입문 타짜 (3턴 컷)",
   "first": "ai",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "1턴 매조 폭탄 + 3턴 고도리·홍단·삼광 + 광박",
   "floor": [
    "m01-02",
    "m02-01",
    "m03-02",
    "m04-01",
    "m08-02",
    "m05-01",
    "m06-01",
    "m10-01"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m03-01",
    "m08-01",
    "m01-03",
    "m01-04",
    "m03-03",
    "m04-02",
    "m04-03"
   ],
   "handPlayer": [
    "m05-02",
    "m05-03",
    "m06-02",
    "m06-03",
    "m07-02",
    "m07-03",
    "m10-02",
    "m10-03",
    "m11-03",
    "m11-04"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m03-04",
    "m05-04",
    "m06-04",
    "m07-01",
    "m07-04",
    "m08-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m10-04",
    "m11-01",
    "m11-02",
    "m12-01",
    "m12-03",
    "m12-04",
    "m08-03",
    "m12-02",
    "m01-01",
    "m09-02",
    "m04-04"
   ],
   "drawOrder": [
    "m04-04",
    "m09-02",
    "m01-01",
    "m12-02",
    "m08-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m08-01"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m03-01",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 40,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     2
    ],
    "goCount": 0,
    "aiBaseMin": 11,
    "aiBaseMax": 11,
    "aiFinalPtsMin": 44,
    "aiFinalPtsMax": 44,
    "aiFinalPtsMaxZeroPiPibak": 44,
    "minAmountAtStake100": 4400,
    "maxAmountAtStake100": 4400
   },
   "boss": false
  },
  {
   "no": 3,
   "stage": 3,
   "variant": "aiFirst",
   "id": "ai-03-cheongdan-chodan-gukjin",
   "title": "청단·초단·국진 폭탄",
   "tier": "1단계 · 입문 타짜 (3턴 컷)",
   "first": "ai",
   "turns": 3,
   "gukjin": "double",
   "summary": "쪽 원천 봉쇄 + 3턴 국진(쌍피) 폭탄으로 청단·초단·피박",
   "floor": [
    "m04-02",
    "m05-02",
    "m06-02",
    "m07-02",
    "m09-02",
    "m10-02",
    "m02-01",
    "m08-02"
   ],
   "handAi": [
    "m04-03",
    "m06-03",
    "m09-01",
    "m09-03",
    "m09-04",
    "m04-01",
    "m05-01",
    "m06-01",
    "m07-01",
    "m10-01"
   ],
   "handPlayer": [
    "m01-03",
    "m01-04",
    "m02-03",
    "m02-04",
    "m03-03",
    "m03-04",
    "m08-03",
    "m08-04",
    "m11-03",
    "m11-04"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-01",
    "m01-02",
    "m02-02",
    "m03-01",
    "m03-02",
    "m04-04",
    "m05-04",
    "m06-04",
    "m07-04",
    "m08-01",
    "m10-04",
    "m11-01",
    "m11-02",
    "m12-01",
    "m12-04",
    "m10-03",
    "m12-03",
    "m07-03",
    "m12-02",
    "m05-03"
   ],
   "drawOrder": [
    "m05-03",
    "m12-02",
    "m07-03",
    "m12-03",
    "m10-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m04-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 15,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     1
    ],
    "goCount": 0,
    "aiBaseMin": 8,
    "aiBaseMax": 10,
    "aiFinalPtsMin": 16,
    "aiFinalPtsMax": 36,
    "aiFinalPtsMaxZeroPiPibak": 40,
    "minAmountAtStake100": 1600,
    "maxAmountAtStake100": 3600
   },
   "boss": false
  },
  {
   "no": 4,
   "stage": 4,
   "variant": "aiFirst",
   "id": "ai-04-triple-bomb-5gwang",
   "title": "트리플 폭탄 5광 학살 (3턴 32배)",
   "tier": "2단계 · 전술 타짜 (특수 콤보)",
   "first": "ai",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "1·2·3턴 연속 3연발 폭탄(×8) + 5광 + 광박 + 강제피박 = 3턴 컷 672~736점",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m04-01",
    "m06-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-03",
    "m01-04",
    "m03-02",
    "m03-03",
    "m03-04",
    "m11-02",
    "m11-03"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m05-01",
    "m05-02",
    "m06-02",
    "m06-03",
    "m07-01",
    "m07-03"
   ],
   "deck": [
    "m02-04",
    "m04-04",
    "m05-03",
    "m05-04",
    "m06-04",
    "m07-02",
    "m07-04",
    "m09-01",
    "m09-02",
    "m10-01",
    "m10-02",
    "m10-03",
    "m10-04",
    "m12-02",
    "m12-03",
    "m12-04",
    "m09-04",
    "m08-04",
    "m09-03",
    "m08-03",
    "m08-02",
    "m11-04"
   ],
   "drawOrder": [
    "m11-04",
    "m08-02",
    "m08-03",
    "m09-03",
    "m08-04",
    "m09-04",
    "m12-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 3,
     "ids": [
      "m03-02",
      "m03-03",
      "m03-04"
     ]
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 69,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     1,
     2
    ],
    "goCount": 0,
    "aiBaseMin": 22,
    "aiBaseMax": 23,
    "aiFinalPtsMin": 704,
    "aiFinalPtsMax": 736,
    "aiFinalPtsMaxZeroPiPibak": 736,
    "minAmountAtStake100": 70400,
    "maxAmountAtStake100": 73600
   },
   "boss": false
  },
  {
   "no": 5,
   "stage": 5,
   "variant": "aiFirst",
   "id": "ai-05-double-bonus-5gwang-1go",
   "title": "쌍보너스 5광·오동폭탄 1고 (강제 피박)",
   "tier": "2단계 · 전술 타짜 (특수 콤보)",
   "first": "ai",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "1턴 쌍보너스+오동폭탄 → 2턴 1고 + 강제 2피 피박 → 3턴 5광 160점 고정",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m06-01",
    "m07-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m11-02",
    "m11-03",
    "m11-04",
    "m01-02",
    "m03-02",
    "m08-02",
    "m12-02",
    "m12-03"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-02",
    "m06-03",
    "m07-02",
    "m07-03"
   ],
   "deck": [
    "m02-04",
    "m03-04",
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-04",
    "m07-04",
    "m08-04",
    "m09-01",
    "m09-02",
    "m10-01",
    "m10-02",
    "m10-03",
    "m10-04",
    "m01-04",
    "m09-04",
    "m08-03",
    "m09-03",
    "m03-03",
    "m01-03",
    "m12-04"
   ],
   "drawOrder": [
    "m12-04",
    "m01-03",
    "m03-03",
    "m09-03",
    "m08-03",
    "m09-04",
    "m01-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m12-04",
     "call_go": true
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m01-03",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 48,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     2,
     4
    ],
    "goCount": 1,
    "aiBaseMin": 19,
    "aiBaseMax": 19,
    "aiFinalPtsMin": 160,
    "aiFinalPtsMax": 160,
    "aiFinalPtsMaxZeroPiPibak": 160,
    "minAmountAtStake100": 16000,
    "maxAmountAtStake100": 16000
   },
   "boss": false
  },
  {
   "no": 6,
   "stage": 6,
   "variant": "aiFirst",
   "id": "ai-06-meongdda-double-bomb-1go",
   "title": "고도리·7열끗 멍따 + 더블폭탄 1고",
   "tier": "2단계 · 전술 타짜 (특수 콤보)",
   "first": "ai",
   "turns": 4,
   "gukjin": "yeol",
   "summary": "매조+국화 더블폭탄(×4) + 7열끗 멍따(×2) + 고도리 1고",
   "floor": [
    "m02-01",
    "m04-01",
    "m05-01",
    "m06-01",
    "m07-01",
    "m08-02",
    "m09-01",
    "m10-01"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m05-03",
    "m08-03",
    "m09-02",
    "m09-03",
    "m09-04",
    "m04-02",
    "m05-02"
   ],
   "handPlayer": [
    "m01-03",
    "m01-04",
    "m03-03",
    "m03-04",
    "m10-02",
    "m10-03",
    "m11-03",
    "m11-04",
    "m12-02",
    "m12-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-01",
    "m03-01",
    "m04-04",
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m08-01",
    "m11-01",
    "m11-02",
    "m12-01",
    "m12-04",
    "m08-04",
    "m10-04",
    "m07-03",
    "m03-02",
    "m06-03",
    "m01-02",
    "m04-03"
   ],
   "drawOrder": [
    "m04-03",
    "m01-02",
    "m06-03",
    "m03-02",
    "m07-03",
    "m10-04",
    "m08-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m05-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m08-03",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-02",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 145,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     4
    ],
    "goCount": 1,
    "aiBaseMin": 8,
    "aiBaseMax": 9,
    "aiFinalPtsMin": 72,
    "aiFinalPtsMax": 160,
    "aiFinalPtsMaxZeroPiPibak": 160,
    "minAmountAtStake100": 7200,
    "maxAmountAtStake100": 16000
   },
   "boss": false
  },
  {
   "no": 7,
   "stage": 7,
   "variant": "aiFirst",
   "id": "ai-07-shake-double-bomb-5gwang-1go",
   "title": "흔들기 + 더블폭탄 + 5광 1고 (강제 피박)",
   "tier": "3단계 · 파산 특급 타짜 (4~5턴)",
   "first": "ai",
   "turns": 4,
   "gukjin": "yeol",
   "summary": "1턴 쌍보너스+매조 흔들기 → 2·3턴 더블폭탄 1고 + 강제 피박 → 4턴 5광 704~736점",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m04-01",
    "m05-01",
    "m06-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m02-02",
    "m02-03",
    "m02-04",
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m03-02",
    "m04-04",
    "m05-04",
    "m06-04",
    "m07-02",
    "m07-04",
    "m08-02",
    "m08-04",
    "m09-01",
    "m10-03",
    "m10-04",
    "m12-02",
    "m12-03",
    "m03-04",
    "m09-02",
    "m02-01",
    "m09-04",
    "m08-03",
    "m09-03",
    "m03-03",
    "m12-04",
    "m11-04"
   ],
   "drawOrder": [
    "m11-04",
    "m12-04",
    "m03-03",
    "m09-03",
    "m08-03",
    "m09-04",
    "m02-01",
    "m09-02",
    "m03-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "shake",
     "id": "m02-02"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "call_go": true
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 337,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     1,
     3
    ],
    "goCount": 1,
    "aiBaseMin": 21,
    "aiBaseMax": 22,
    "aiFinalPtsMin": 704,
    "aiFinalPtsMax": 736,
    "aiFinalPtsMaxZeroPiPibak": 736,
    "minAmountAtStake100": 70400,
    "maxAmountAtStake100": 73600
   },
   "boss": false
  },
  {
   "no": 8,
   "stage": 8,
   "variant": "aiFirst",
   "id": "ai-08-nade-bomb-2go-staircase",
   "title": "수류탄+폭탄+패스 2고 연타 (강제 피박)",
   "tier": "3단계 · 파산 특급 타짜 (4~5턴)",
   "first": "ai",
   "turns": 5,
   "gukjin": "yeol",
   "summary": "수류탄(2+2)+폭탄(3+1)+패스 연계 + 강제 피박으로 2고 고도리·홍단·4광 288~304점",
   "floor": [
    "m01-01",
    "m01-02",
    "m02-01",
    "m03-02",
    "m04-01",
    "m08-02",
    "m11-01",
    "m05-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-03",
    "m01-04",
    "m02-02",
    "m02-03",
    "m02-04",
    "m03-01",
    "m08-01",
    "m04-02"
   ],
   "handPlayer": [
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-02",
    "m10-03",
    "m12-02",
    "m12-03"
   ],
   "deck": [
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m08-03",
    "m08-04",
    "m10-01",
    "m10-04",
    "m12-01",
    "m12-04",
    "m04-03",
    "m09-04",
    "m11-02",
    "m09-03",
    "m03-04",
    "m09-01",
    "m03-03",
    "m09-02",
    "m04-04",
    "m11-04",
    "m11-03"
   ],
   "drawOrder": [
    "m11-03",
    "m11-04",
    "m04-04",
    "m09-02",
    "m03-03",
    "m09-01",
    "m03-04",
    "m09-03",
    "m11-02",
    "m09-04",
    "m04-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "nade",
     "month": 1,
     "ids": [
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m08-01",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "pass",
     "call_go": true
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m03-01",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 322,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     6
    ],
    "goCount": 2,
    "aiBaseMin": 16,
    "aiBaseMax": 17,
    "aiFinalPtsMin": 288,
    "aiFinalPtsMax": 304,
    "aiFinalPtsMaxZeroPiPibak": 304,
    "minAmountAtStake100": 28800,
    "maxAmountAtStake100": 30400
   },
   "boss": false
  },
  {
   "no": 9,
   "stage": 9,
   "variant": "aiFirst",
   "id": "ai-09-3go-5gwang-double-bomb-bankrupt",
   "title": "3고·5광·홍단·더블폭탄 파산특급 (강제 피박)",
   "tier": "4단계 · 전설의 파산 타짜 (단판 파산)",
   "first": "ai",
   "turns": 5,
   "gukjin": "yeol",
   "summary": "2턴 1고 → 3턴 2고 → 4턴 3고(×2) + 강제 피박 → 5턴 5광·홍단·17피 928~960점",
   "floor": [
    "m01-01",
    "m03-01",
    "m03-02",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m02-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03",
    "m08-02",
    "m12-02",
    "m12-03"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m08-04",
    "m10-03",
    "m10-04",
    "m02-04",
    "m09-04",
    "m03-04",
    "m09-03",
    "m02-03",
    "m09-01",
    "m08-03",
    "m09-02",
    "m03-03",
    "m12-04",
    "m11-04"
   ],
   "drawOrder": [
    "m11-04",
    "m12-04",
    "m03-03",
    "m09-02",
    "m08-03",
    "m09-01",
    "m02-03",
    "m09-03",
    "m03-04",
    "m09-04",
    "m02-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ],
     "flip_pick": "m03-01"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "call_go": true
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04",
     "flip_pick": "m02-01",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "pass",
     "call_go": true
    },
    {
     "turn": 5,
     "type": "pass",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 210,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     5
    ],
    "goCount": 3,
    "aiBaseMin": 26,
    "aiBaseMax": 27,
    "aiFinalPtsMin": 928,
    "aiFinalPtsMax": 960,
    "aiFinalPtsMaxZeroPiPibak": 960,
    "minAmountAtStake100": 92800,
    "maxAmountAtStake100": 96000
   },
   "boss": false
  },
  {
   "no": 10,
   "stage": 10,
   "variant": "aiFirst",
   "id": "ai-10-final-boss-1856pt-annihilation",
   "title": "최종 보스: 3고·흔들기·더블폭탄·5광 (64배 파산)",
   "tier": "4단계 · 전설의 파산 타짜 (단판 파산)",
   "first": "ai",
   "turns": 5,
   "gukjin": "yeol",
   "summary": "3고(×2) × 흔들기(×2) × 더블폭탄(×4) × 광박(×2) × 강제피박(×2) = 64배 고정 1,856점",
   "floor": [
    "m01-01",
    "m03-01",
    "m03-02",
    "m08-01",
    "m08-02",
    "m11-01",
    "m12-01",
    "m12-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03",
    "m02-02",
    "m02-03",
    "m02-04"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m02-01",
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m10-03",
    "m10-04",
    "m08-04",
    "m09-04",
    "m03-04",
    "m09-03",
    "m12-04",
    "m09-01",
    "m08-03",
    "m09-02",
    "m03-03",
    "m12-03",
    "m11-04"
   ],
   "drawOrder": [
    "m11-04",
    "m12-03",
    "m03-03",
    "m09-02",
    "m08-03",
    "m09-01",
    "m12-04",
    "m09-03",
    "m03-04",
    "m09-04",
    "m08-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ],
     "flip_pick": "m03-01"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "flip_pick": "m08-01",
     "call_go": true
    },
    {
     "turn": 3,
     "type": "shake",
     "id": "m02-03",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m02-02",
     "call_go": true
    },
    {
     "turn": 5,
     "type": "pass",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 210,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     6
    ],
    "goCount": 3,
    "aiBaseMin": 26,
    "aiBaseMax": 26,
    "aiFinalPtsMin": 1856,
    "aiFinalPtsMax": 1856,
    "aiFinalPtsMaxZeroPiPibak": 1856,
    "minAmountAtStake100": 185600,
    "maxAmountAtStake100": 185600
   },
   "boss": false
  }
 ],
 "playerFirst": [
  {
   "no": 1,
   "stage": 1,
   "variant": "playerFirst",
   "id": "pl-01-5gwang-blitz",
   "title": "[후공] 초속 5광 독식",
   "tier": "1단계 · 입문 타짜 (후공 3턴 컷)",
   "first": "player",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "유저가 선공을 잡아도 후공 3턴 만에 5광(15점) + 광박 30점 고정",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m06-01",
    "m07-01"
   ],
   "handAi": [
    "m01-03",
    "m08-03",
    "m12-04",
    "m01-02",
    "m03-02",
    "m03-04",
    "m08-02",
    "m11-02",
    "m11-04",
    "m12-02"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-02",
    "m06-03",
    "m07-02",
    "m07-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m02-04",
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-04",
    "m07-04",
    "m08-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m10-03",
    "m10-04",
    "m12-03",
    "m01-04",
    "m10-02",
    "m11-03",
    "m10-01",
    "m03-03",
    "m09-02"
   ],
   "drawOrder": [
    "m09-02",
    "m03-03",
    "m10-01",
    "m11-03",
    "m10-02",
    "m01-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m08-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 144,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     3
    ],
    "goCount": 0,
    "aiBaseMin": 15,
    "aiBaseMax": 15,
    "aiFinalPtsMin": 30,
    "aiFinalPtsMax": 30,
    "aiFinalPtsMaxZeroPiPibak": 30,
    "minAmountAtStake100": 3000,
    "maxAmountAtStake100": 3000
   },
   "boss": false
  },
  {
   "no": 2,
   "stage": 2,
   "variant": "playerFirst",
   "id": "pl-02-godori-hongdan-bomb",
   "title": "[후공] 고도리·홍단·삼광 폭탄",
   "tier": "1단계 · 입문 타짜 (후공 3턴 컷)",
   "first": "player",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "선공 뺏겨도 후공 1턴 매조폭탄 → 3턴 고도리·홍단·삼광 44점 고정",
   "floor": [
    "m01-02",
    "m02-01",
    "m03-02",
    "m04-01",
    "m08-02",
    "m05-01",
    "m06-01",
    "m10-01"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m03-01",
    "m08-01",
    "m01-03",
    "m01-04",
    "m03-03",
    "m04-02",
    "m04-03"
   ],
   "handPlayer": [
    "m05-02",
    "m05-03",
    "m06-02",
    "m06-03",
    "m07-02",
    "m07-03",
    "m10-02",
    "m10-03",
    "m11-03",
    "m11-04"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m03-04",
    "m05-04",
    "m06-04",
    "m07-01",
    "m07-04",
    "m08-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m10-04",
    "m11-01",
    "m11-02",
    "m12-01",
    "m12-04",
    "m08-03",
    "m12-03",
    "m01-01",
    "m12-02",
    "m04-04",
    "m09-02"
   ],
   "drawOrder": [
    "m09-02",
    "m04-04",
    "m12-02",
    "m01-01",
    "m12-03",
    "m08-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m08-01"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m03-01",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 199,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     3
    ],
    "goCount": 0,
    "aiBaseMin": 11,
    "aiBaseMax": 11,
    "aiFinalPtsMin": 44,
    "aiFinalPtsMax": 44,
    "aiFinalPtsMaxZeroPiPibak": 44,
    "minAmountAtStake100": 4400,
    "maxAmountAtStake100": 4400
   },
   "boss": false
  },
  {
   "no": 3,
   "stage": 3,
   "variant": "playerFirst",
   "id": "pl-03-cheongdan-chodan-gukjin",
   "title": "[후공] 청단·초단·국진 폭탄",
   "tier": "1단계 · 입문 타짜 (후공 3턴 컷)",
   "first": "player",
   "turns": 3,
   "gukjin": "double",
   "summary": "선공 내주고도 쪽 원천 봉쇄 + 후공 3턴 국진쌍피 폭탄 청단·초단",
   "floor": [
    "m04-02",
    "m05-02",
    "m06-02",
    "m07-02",
    "m09-02",
    "m10-02",
    "m02-01",
    "m08-02"
   ],
   "handAi": [
    "m04-03",
    "m06-03",
    "m09-01",
    "m09-03",
    "m09-04",
    "m04-01",
    "m05-01",
    "m06-01",
    "m07-01",
    "m10-01"
   ],
   "handPlayer": [
    "m01-03",
    "m01-04",
    "m02-03",
    "m02-04",
    "m03-03",
    "m03-04",
    "m08-03",
    "m08-04",
    "m11-03",
    "m11-04"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-01",
    "m01-02",
    "m02-02",
    "m03-01",
    "m03-02",
    "m04-04",
    "m05-04",
    "m06-04",
    "m07-04",
    "m08-01",
    "m10-04",
    "m11-01",
    "m11-02",
    "m12-04",
    "m10-03",
    "m12-01",
    "m07-03",
    "m12-03",
    "m05-03",
    "m12-02"
   ],
   "drawOrder": [
    "m12-02",
    "m05-03",
    "m12-03",
    "m07-03",
    "m12-01",
    "m10-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m04-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 30,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     2
    ],
    "goCount": 0,
    "aiBaseMin": 8,
    "aiBaseMax": 9,
    "aiFinalPtsMin": 16,
    "aiFinalPtsMax": 36,
    "aiFinalPtsMaxZeroPiPibak": 36,
    "minAmountAtStake100": 1600,
    "maxAmountAtStake100": 3600
   },
   "boss": false
  },
  {
   "no": 4,
   "stage": 4,
   "variant": "playerFirst",
   "id": "pl-04-triple-bomb-5gwang",
   "title": "[후공] 트리플 폭탄 5광 학살 (3턴 32배)",
   "tier": "2단계 · 전술 타짜 (후공 특수 콤보)",
   "first": "player",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "유저 선공 후 후공 1·2·3턴 3연발 폭탄(×8) + 5광 + 광박 + 강제피박 = 672~736점",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m04-01",
    "m06-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-03",
    "m01-04",
    "m03-02",
    "m03-03",
    "m03-04",
    "m11-02",
    "m11-03"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m05-01",
    "m05-02",
    "m06-02",
    "m06-03",
    "m07-01",
    "m07-03"
   ],
   "deck": [
    "m02-04",
    "m04-04",
    "m05-03",
    "m05-04",
    "m06-04",
    "m07-02",
    "m07-04",
    "m09-01",
    "m09-02",
    "m10-01",
    "m10-02",
    "m10-04",
    "m12-02",
    "m12-03",
    "m12-04",
    "m10-03",
    "m08-04",
    "m09-04",
    "m08-03",
    "m08-02",
    "m11-04",
    "m09-03"
   ],
   "drawOrder": [
    "m09-03",
    "m11-04",
    "m08-02",
    "m08-03",
    "m09-04",
    "m08-04",
    "m10-03",
    "m12-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 3,
     "ids": [
      "m03-02",
      "m03-03",
      "m03-04"
     ]
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 337,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     2
    ],
    "goCount": 0,
    "aiBaseMin": 23,
    "aiBaseMax": 24,
    "aiFinalPtsMin": 368,
    "aiFinalPtsMax": 768,
    "aiFinalPtsMaxZeroPiPibak": 768,
    "minAmountAtStake100": 36800,
    "maxAmountAtStake100": 76800
   },
   "boss": false
  },
  {
   "no": 5,
   "stage": 5,
   "variant": "playerFirst",
   "id": "pl-05-double-bonus-5gwang-1go",
   "title": "[후공] 쌍보너스 5광·오동폭탄 1고 (강제 피박)",
   "tier": "2단계 · 전술 타짜 (후공 특수 콤보)",
   "first": "player",
   "turns": 3,
   "gukjin": "yeol",
   "summary": "선공 내주고도 쌍보너스+오동폭탄 → 2턴 1고 + 강제피박 → 3턴 5광 160~168점",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m04-01",
    "m06-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m11-02",
    "m11-03",
    "m11-04",
    "m01-02",
    "m03-02",
    "m08-02",
    "m12-02",
    "m12-03"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m05-01",
    "m05-02",
    "m06-02",
    "m06-03",
    "m07-01",
    "m07-03"
   ],
   "deck": [
    "m02-04",
    "m03-04",
    "m04-04",
    "m05-03",
    "m05-04",
    "m06-04",
    "m07-02",
    "m07-04",
    "m08-04",
    "m09-01",
    "m09-02",
    "m10-02",
    "m10-03",
    "m10-04",
    "m01-04",
    "m10-01",
    "m08-03",
    "m09-04",
    "m03-03",
    "m01-03",
    "m12-04",
    "m09-03"
   ],
   "drawOrder": [
    "m09-03",
    "m12-04",
    "m01-03",
    "m03-03",
    "m09-04",
    "m08-03",
    "m10-01",
    "m01-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m12-04",
     "call_go": true
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m01-03",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 251,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     2,
     4
    ],
    "goCount": 1,
    "aiBaseMin": 19,
    "aiBaseMax": 20,
    "aiFinalPtsMin": 160,
    "aiFinalPtsMax": 168,
    "aiFinalPtsMaxZeroPiPibak": 168,
    "minAmountAtStake100": 16000,
    "maxAmountAtStake100": 16800
   },
   "boss": false
  },
  {
   "no": 6,
   "stage": 6,
   "variant": "playerFirst",
   "id": "pl-06-meongdda-double-bomb-1go",
   "title": "[후공] 고도리·7열끗 멍따 + 더블폭탄 1고",
   "tier": "2단계 · 전술 타짜 (후공 특수 콤보)",
   "first": "player",
   "turns": 4,
   "gukjin": "yeol",
   "summary": "선공 뺏겨도 후공 4턴 매조+국화 더블폭탄 + 7열끗 멍따 + 고도리 1고",
   "floor": [
    "m02-01",
    "m04-01",
    "m05-01",
    "m06-01",
    "m07-01",
    "m08-02",
    "m09-01",
    "m10-01"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m05-03",
    "m08-03",
    "m09-02",
    "m09-03",
    "m09-04",
    "m04-02",
    "m05-02"
   ],
   "handPlayer": [
    "m01-03",
    "m01-04",
    "m03-03",
    "m03-04",
    "m10-02",
    "m10-03",
    "m11-03",
    "m11-04",
    "m12-02",
    "m12-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-01",
    "m03-01",
    "m04-04",
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m11-01",
    "m11-02",
    "m12-01",
    "m12-04",
    "m08-04",
    "m08-01",
    "m07-03",
    "m10-04",
    "m06-03",
    "m03-02",
    "m04-03",
    "m01-02"
   ],
   "drawOrder": [
    "m01-02",
    "m04-03",
    "m03-02",
    "m06-03",
    "m10-04",
    "m07-03",
    "m08-01",
    "m08-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m05-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m08-03",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-02",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 476,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     0,
     4
    ],
    "goCount": 1,
    "aiBaseMin": 8,
    "aiBaseMax": 12,
    "aiFinalPtsMin": 72,
    "aiFinalPtsMax": 208,
    "aiFinalPtsMaxZeroPiPibak": 208,
    "minAmountAtStake100": 7200,
    "maxAmountAtStake100": 20800
   },
   "boss": true
  },
  {
   "no": 7,
   "stage": 7,
   "variant": "playerFirst",
   "id": "pl-07-shake-double-bomb-5gwang-1go",
   "title": "[후공] 흔들기 + 더블폭탄 + 5광 1고 (강제 피박)",
   "tier": "3단계 · 파산 특급 타짜 (후공 4~5턴)",
   "first": "player",
   "turns": 4,
   "gukjin": "yeol",
   "summary": "선공 내주고도 후공 흔들기+더블폭탄+5광 1고 + 강제피박 704~736점",
   "floor": [
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01",
    "m04-01",
    "m05-01",
    "m06-04"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m02-02",
    "m02-03",
    "m02-04",
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m03-02",
    "m04-04",
    "m05-04",
    "m06-02",
    "m07-02",
    "m07-04",
    "m08-02",
    "m08-04",
    "m10-03",
    "m10-04",
    "m12-02",
    "m12-03",
    "m03-04",
    "m09-04",
    "m02-01",
    "m09-03",
    "m08-03",
    "m09-01",
    "m03-03",
    "m12-04",
    "m11-04",
    "m09-02"
   ],
   "drawOrder": [
    "m09-02",
    "m11-04",
    "m12-04",
    "m03-03",
    "m09-01",
    "m08-03",
    "m09-03",
    "m02-01",
    "m09-04",
    "m03-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "shake",
     "id": "m02-02"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "call_go": true
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 670,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     6
    ],
    "goCount": 1,
    "aiBaseMin": 20,
    "aiBaseMax": 22,
    "aiFinalPtsMin": 672,
    "aiFinalPtsMax": 736,
    "aiFinalPtsMaxZeroPiPibak": 736,
    "minAmountAtStake100": 67200,
    "maxAmountAtStake100": 73600
   },
   "boss": false
  },
  {
   "no": 8,
   "stage": 8,
   "variant": "playerFirst",
   "id": "pl-08-nade-bomb-2go-staircase",
   "title": "[후공] 수류탄+폭탄+패스 2고 연타 (강제 피박)",
   "tier": "3단계 · 파산 특급 타짜 (후공 4~5턴)",
   "first": "player",
   "turns": 5,
   "gukjin": "yeol",
   "summary": "선공 내주고도 후공 수류탄+폭탄+패스 2고 + 강제피박 288~304점",
   "floor": [
    "m01-01",
    "m01-02",
    "m02-01",
    "m03-02",
    "m04-01",
    "m08-02",
    "m11-01",
    "m05-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-03",
    "m01-04",
    "m02-02",
    "m02-03",
    "m02-04",
    "m03-01",
    "m08-01",
    "m04-02"
   ],
   "handPlayer": [
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-02",
    "m10-03",
    "m12-02",
    "m12-03"
   ],
   "deck": [
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m08-04",
    "m10-01",
    "m10-04",
    "m12-01",
    "m12-04",
    "m04-03",
    "m08-03",
    "m11-02",
    "m09-04",
    "m03-04",
    "m09-03",
    "m03-03",
    "m09-01",
    "m04-04",
    "m11-04",
    "m11-03",
    "m09-02"
   ],
   "drawOrder": [
    "m09-02",
    "m11-03",
    "m11-04",
    "m04-04",
    "m09-01",
    "m03-03",
    "m09-03",
    "m03-04",
    "m09-04",
    "m11-02",
    "m08-03",
    "m04-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "nade",
     "month": 1,
     "ids": [
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m08-01",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "pass",
     "call_go": true
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m03-01",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 620,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     7
    ],
    "goCount": 2,
    "aiBaseMin": 16,
    "aiBaseMax": 17,
    "aiFinalPtsMin": 288,
    "aiFinalPtsMax": 304,
    "aiFinalPtsMaxZeroPiPibak": 304,
    "minAmountAtStake100": 28800,
    "maxAmountAtStake100": 30400
   },
   "boss": false
  },
  {
   "no": 9,
   "stage": 9,
   "variant": "playerFirst",
   "id": "pl-09-3go-5gwang-double-bomb-bankrupt",
   "title": "[후공] 3고·5광·홍단·더블폭탄 파산특급 (강제 피박)",
   "tier": "4단계 · 전설의 파산 타짜 (후공 단판 파산)",
   "first": "player",
   "turns": 5,
   "gukjin": "yeol",
   "summary": "선공 뺏겨도 후공 3고(×2)+5광+홍단+더블폭탄+강제피박 928~960점 단판 파산",
   "floor": [
    "m01-01",
    "m03-01",
    "m03-02",
    "m08-01",
    "m11-01",
    "m12-01",
    "m02-01",
    "m02-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03",
    "m08-02",
    "m12-02",
    "m08-04"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m10-03",
    "m10-04",
    "m02-04",
    "m12-03",
    "m03-04",
    "m09-04",
    "m02-03",
    "m09-03",
    "m08-03",
    "m09-01",
    "m03-03",
    "m12-04",
    "m11-04",
    "m09-02"
   ],
   "drawOrder": [
    "m09-02",
    "m11-04",
    "m12-04",
    "m03-03",
    "m09-01",
    "m08-03",
    "m09-03",
    "m02-03",
    "m09-04",
    "m03-04",
    "m12-03",
    "m02-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ],
     "flip_pick": "m03-01"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "call_go": true
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04",
     "flip_pick": "m02-01",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "pass",
     "call_go": true
    },
    {
     "turn": 5,
     "type": "pass",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 476,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     6
    ],
    "goCount": 3,
    "aiBaseMin": 26,
    "aiBaseMax": 27,
    "aiFinalPtsMin": 928,
    "aiFinalPtsMax": 960,
    "aiFinalPtsMaxZeroPiPibak": 960,
    "minAmountAtStake100": 92800,
    "maxAmountAtStake100": 96000
   },
   "boss": false
  },
  {
   "no": 10,
   "stage": 10,
   "variant": "playerFirst",
   "id": "pl-10-final-boss-1856pt-annihilation",
   "title": "[후공] 최종 보스: 3고·흔들기·더블폭탄·5광 (64배 파산)",
   "tier": "4단계 · 전설의 파산 타짜 (후공 단판 파산)",
   "first": "player",
   "turns": 5,
   "gukjin": "yeol",
   "summary": "선공 내주고도 3고×흔들기×더블폭탄×광박×강제피박 = 64배 1,856점 단판 파산",
   "floor": [
    "m01-01",
    "m03-01",
    "m03-02",
    "m08-01",
    "m08-02",
    "m11-01",
    "m12-01",
    "m12-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03",
    "m02-02",
    "m02-03",
    "m02-04"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-01",
    "m06-03",
    "m07-01",
    "m07-03",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m04-01",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-02",
    "m06-04",
    "m07-02",
    "m07-04",
    "m10-03",
    "m10-04",
    "m08-04",
    "m02-01",
    "m03-04",
    "m09-04",
    "m12-04",
    "m09-03",
    "m08-03",
    "m09-01",
    "m03-03",
    "m12-03",
    "m11-04",
    "m09-02"
   ],
   "drawOrder": [
    "m09-02",
    "m11-04",
    "m12-03",
    "m03-03",
    "m09-01",
    "m08-03",
    "m09-03",
    "m12-04",
    "m09-04",
    "m03-04",
    "m02-01",
    "m08-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ],
     "flip_pick": "m03-01"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "flip_pick": "m08-01",
     "call_go": true
    },
    {
     "turn": 3,
     "type": "shake",
     "id": "m02-03",
     "call_go": true
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m02-02",
     "call_go": true
    },
    {
     "turn": 5,
     "type": "pass",
     "is_final": true
    }
   ],
   "verification": {
    "verifiedStates": 476,
    "aiWinRate": 1,
    "playerMaxScore": 0,
    "playerPiRange": [
     4,
     6
    ],
    "goCount": 3,
    "aiBaseMin": 26,
    "aiBaseMax": 27,
    "aiFinalPtsMin": 1856,
    "aiFinalPtsMax": 1920,
    "aiFinalPtsMaxZeroPiPibak": 1920,
    "minAmountAtStake100": 185600,
    "maxAmountAtStake100": 192000
   },
   "boss": false
  }
 ],
 "extreme": [
  {
   "no": 0,
   "stage": 0,
   "variant": "extreme",
   "kind": "boss",
   "id": "boss-7go-ai-first",
   "title": "초장기 7고 난공불락 보스 (타짜 선공 · 1,856~38,912점 전수 증명)",
   "tier": "번외 · 초장기 난공불락 보스 (전수 DP 증명)",
   "first": "ai",
   "turns": 9,
   "gukjin": "double",
   "summary": "2턴 1고 → 4~7고 × 더블폭탄(×4) × 흔들기(×2) × 광박(×2) × 피박(×2). 24,241개 전체 도달 가능 상태 전수 DP 검증 결과 유저 수학적 상한 6점(<7점), AI 승률 100% 확정.",
   "floor": [
    "m11-01",
    "m01-01",
    "m03-01",
    "m03-02",
    "m09-01",
    "m12-01",
    "m02-01",
    "m12-03"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m11-02",
    "m11-03",
    "m11-04",
    "m01-02",
    "m01-03",
    "m01-04",
    "m08-01",
    "m08-03"
   ],
   "handPlayer": [
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-02",
    "m06-01",
    "m06-02",
    "m07-01",
    "m07-02",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m04-02",
    "m04-04",
    "m12-02",
    "m08-02",
    "m10-04",
    "m09-04",
    "m07-04",
    "m02-04",
    "m06-04",
    "m02-03",
    "m05-04",
    "m03-04",
    "m10-03",
    "m09-02",
    "m07-03",
    "m09-03",
    "m06-03",
    "m12-04",
    "m05-03",
    "m03-03",
    "m02-02",
    "m08-04"
   ],
   "drawOrder": [
    "m08-04",
    "m02-02",
    "m03-03",
    "m05-03",
    "m12-04",
    "m06-03",
    "m09-03",
    "m07-03",
    "m09-02",
    "m10-03",
    "m03-04",
    "m05-04",
    "m02-03",
    "m06-04",
    "m02-04",
    "m07-04",
    "m09-04",
    "m10-04",
    "m08-02"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "flip_pick": "m03-01"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ],
     "flip_pick": "m12-01"
    },
    {
     "turn": 3,
     "type": "shake",
     "id": "m08-03",
     "gukjin": "double"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m08-04"
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m08-01"
    },
    {
     "turn": 6,
     "type": "card",
     "id": "m02-02"
    },
    {
     "turn": 7,
     "type": "pass"
    },
    {
     "turn": 8,
     "type": "pass"
    },
    {
     "turn": 9,
     "type": "pass",
     "is_final": true
    }
   ],
   "goPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "goGrow": true,
   "exhaustiveProof": {
    "method": "exhaustive_state_space_dp",
    "uniqueReachableStates": 24241,
    "aiWinRateProven": 1,
    "playerExactMaxScore": 6,
    "playerExactMaxPi": 15,
    "aiExactGoRange": [
     4,
     7
    ],
    "aiExactBaseRange": [
     24,
     31
    ],
    "aiExactFinalPtsRange": [
     1856,
     38912
    ],
    "aiExactAmountRangeAtStake100": [
     185600,
     3891200
    ],
    "engineLastHandNoGoCompliant": true
   }
  },
  {
   "no": 0,
   "stage": 0,
   "variant": "extreme",
   "kind": "boss",
   "id": "boss-6go-player-first",
   "title": "[후공] 초장기 6고 난공불락 보스 (유저 선공 · 1,920~18,944점 전수 증명)",
   "tier": "번외 · 초장기 난공불락 보스 (전수 DP 증명)",
   "first": "player",
   "turns": 8,
   "gukjin": "double",
   "summary": "유저 선공에도 후공 2턴 1고 → 4~6고 × 더블폭탄(×4) × 흔들기(×2) × 광박(×2) × 피박(×2). 20,051개 전체 도달 가능 상태 전수 DP 검증 결과 유저 수학적 상한 5점(<7점), AI 승률 100% 확정.",
   "floor": [
    "m11-01",
    "m01-01",
    "m03-01",
    "m03-02",
    "m09-01",
    "m12-01",
    "m02-01",
    "m12-03"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m11-02",
    "m11-03",
    "m11-04",
    "m01-02",
    "m01-03",
    "m01-04",
    "m08-01",
    "m08-03"
   ],
   "handPlayer": [
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-02",
    "m06-01",
    "m06-02",
    "m07-01",
    "m07-02",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "m04-02",
    "m04-04",
    "m12-02",
    "m09-04",
    "m08-02",
    "m10-04",
    "m02-04",
    "m07-04",
    "m02-03",
    "m06-04",
    "m03-04",
    "m05-04",
    "m09-02",
    "m10-03",
    "m09-03",
    "m07-03",
    "m12-04",
    "m06-03",
    "m03-03",
    "m02-02",
    "m08-04",
    "m05-03"
   ],
   "drawOrder": [
    "m05-03",
    "m08-04",
    "m02-02",
    "m03-03",
    "m06-03",
    "m12-04",
    "m07-03",
    "m09-03",
    "m10-03",
    "m09-02",
    "m05-04",
    "m03-04",
    "m06-04",
    "m02-03",
    "m07-04",
    "m02-04",
    "m10-04",
    "m08-02"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ],
     "flip_pick": "m03-01"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ],
     "flip_pick": "m12-01"
    },
    {
     "turn": 3,
     "type": "shake",
     "id": "m08-03",
     "gukjin": "double"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m08-04"
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m08-01"
    },
    {
     "turn": 6,
     "type": "card",
     "id": "m02-02"
    },
    {
     "turn": 7,
     "type": "pass"
    },
    {
     "turn": 8,
     "type": "pass",
     "is_final": true
    }
   ],
   "goPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "goGrow": true,
   "exhaustiveProof": {
    "method": "exhaustive_state_space_dp",
    "uniqueReachableStates": 20051,
    "aiWinRateProven": 1,
    "playerExactMaxScore": 5,
    "playerExactMaxPi": 14,
    "aiExactGoRange": [
     4,
     6
    ],
    "aiExactBaseRange": [
     24,
     31
    ],
    "aiExactFinalPtsRange": [
     1920,
     18944
    ],
    "aiExactAmountRangeAtStake100": [
     192000,
     1894400
    ],
    "engineLastHandNoGoCompliant": true
   }
  }
 ],
 "bait": {
  "no": 0,
  "stage": 0,
  "variant": "bait",
  "kind": "bait",
  "category": "psychological_bait_gobak",
  "id": "bait-gobak-5gwang-trap",
  "title": "5광 미끼 · 고박 대역전",
  "tier": "번외 · 심리 낚시 타짜 (3턴 7점 미끼)",
  "first": "player",
  "turns": 7,
  "gukjin": "double",
  "lockScript": true,
  "scriptLockNote": "미끼는 유저가 1고를 누르는 순간부터 시작된다 — 유저 점수(7점)를 보고 각본을 접으면(bait: presetRescue) 3턴 보너스 2장·9월 폭탄이 실행되지 않아 함정 자체가 사라진다. 그래서 이 프리셋은 필승 탄과 같이 각본을 접지 않는다.",
  "summary": "유저가 3턴(4광+홍단 7점)에 탐욕을 참고 스톱하면 유저 승리(7~14점). 실제 사람처럼 눈앞의 5광 미끼(손패 12비광 + 바닥 12비열, 상대 0점·피0장)를 보고 '1고'를 누르는 순간, 이후 전 분기(210)에서 100% 타짜 스톱 승리(20+1고=21 × 폭탄×2·피박·독박 ×16 = 336점).",
  "disclaimer": "유저가 3턴(4광+홍단 7점)에 탐욕을 참고 스톱하면 유저 승리(7~14점). 실제 사람처럼 눈앞의 5광 미끼(손패 12비광 + 바닥 12비열, 상대 0점·피0장)를 보고 '1고'를 누르는 순간, 이후 전 분기(210)에서 100% 타짜 스톱 승리(20+1고=21 × 폭탄×2·피박·독박 ×16 = 336점).",
  "floor": [
   "m01-02",
   "m03-02",
   "m08-02",
   "m11-01",
   "m12-02",
   "m09-02",
   "m06-02",
   "m07-02"
  ],
  "handAi": [
   "m05-02",
   "m04-02",
   "bonus1",
   "bonus2",
   "m09-01",
   "m09-03",
   "m09-04",
   "m06-01",
   "m06-03",
   "m06-04"
  ],
  "handPlayer": [
   "m01-01",
   "m03-01",
   "m08-01",
   "m12-01",
   "m01-03",
   "m02-01",
   "m03-03",
   "m08-03",
   "m11-03",
   "m11-04"
  ],
  "deck": [
   "m01-04",
   "m02-03",
   "m03-04",
   "m08-04",
   "m10-01",
   "m12-03",
   "m07-01",
   "m07-04",
   "m05-01",
   "m10-03",
   "m05-04",
   "m04-04",
   "m10-04",
   "m04-03",
   "m12-04",
   "m07-03",
   "m05-03",
   "m11-02",
   "m04-01",
   "m02-04",
   "m10-02",
   "m02-02"
  ],
  "drawOrder": [
   "m02-02",
   "m10-02",
   "m02-04",
   "m04-01",
   "m11-02",
   "m05-03",
   "m07-03",
   "m12-04",
   "m04-03",
   "m10-04",
   "m04-04",
   "m05-04",
   "m10-03",
   "m05-01",
   "m07-04",
   "m07-01"
  ],
  "aiPlan": [
   {
    "turn": 1,
    "type": "card",
    "id": "m05-02",
    "role": "acting_weak_0pt"
   },
   {
    "turn": 2,
    "type": "card",
    "id": "m04-02",
    "role": "acting_weak_0pt"
   },
   {
    "turn": 3,
    "play_bonuses": [
     "bonus1",
     "bonus2"
    ],
    "type": "bomb",
    "month": 9,
    "ids": [
     "m09-01",
     "m09-03",
     "m09-04"
    ],
    "gukjin": "double",
    "role": "snatch_m12_02_bait"
   },
   {
    "turn": 4,
    "type": "bomb",
    "month": 6,
    "call_go": true,
    "ids": [
     "m06-01",
     "m06-03",
     "m06-04"
    ],
   },
   {
    "turn": 5,
    "type": "card",
    "id": "m05-03",
   },
   {
    "turn": 6,
    "type": "card",
    "id": "m07-03",
   },
   {
    "turn": 7,
    "type": "pass",
    "is_final": true
   }
  ],
  "baitMoment": {
   "turn": 3,
   "playerScore": 7,
   "playerRemainingHand": 7,
   "playerBaitCard": "m12-01",
   "floorBaitCard": "m12-02",
   "aiScoreAtBaitMoment": 0,
   "aiPiAtBaitMoment": 0,
   "aiSnatchCard": "m12-04"
  },
  "postBaitExhaustiveProof": {
   "method": "exhaustive_dfs_after_turn3_1go",
   "verifiedBranches": 210,
   "aiWinRateAfterPlayer1Go": 1,
   "aiWins": 210,
   "playerWins": 0,
   "draws": 0,
   "playerMaxScoreAfter1Go": 7,
   "aiExactFinalPts": 336,
   "aiFinalPtsRange": [
    336,
    336
   ],
   "aiExactAmountAtStake100": 33600,
   "aiBaseAtStop": 20,
   "aiGoAtStop": 1,
   "guaranteedMults": [
    "폭탄×2(×4)",
    "피박(×2)",
    "독박(×2)"
   ],
   "totalMultiplier": 16,
   "remeasured": "2026-12-13 tests/bait_trap.js — 실플레이 로그(23:14) 수순 재생(3턴 bonus1→bonus2→9월 폭탄) + 1고 이후 전수 분기, 각본 잠금(lockScript)·스톱 잠금 엔진 기준",
   "previousClaim": "66분기 · 88~136점(×8) — 각본 이탈(presetRescue)·3고 자폭 수정 전 값"
  },
  "goPolicy": "reverse_stop",
  "goPolicyNote": "역전하면 더 고를 부르지 않는다 — 타짜 1고는 4턴 폭탄 한 번뿐이고, 다음 차례에 점수가 늘면 그 자리에서 스톱한다. 유저의 1고가 이미 독박 ×2라 타짜가 고를 더 부를 이유가 없다(2026-12-13 13점 3고 뒤 유저 5광 자폭 수정)."
 },
 "showcase": {
  "id": "showcase-868352-engine-legal",
  "title": "엔진 합법 극한 쇼케이스",
  "label": "극한 쇼케이스 (피클 맞고 엔진 합법): 868,352점",
  "pts": 868352,
  "amountAtStake100": 86835200,
  "preconditions": [
   "양측 협조(쇼케이스 리플레이) 수순",
   "초기 바닥에 9월·10월 3장 묶음 뻑 2개(peoks 2개) 배치 허용",
   "마지막 손패 0장 시 고 불가(자동 스톱) 규칙 100% 준수 — 유저 T9 손패 1장(m12-02) 남은 상태에서 합법 1고, T10 0점 획득으로 자동 스톱 미발동",
   "마지막 턴 싹쓸이 피 뺏기 없음 기준(해당 조건 하 엔진 합법 수학적 상한)"
  ],
  "purpose": "피클 맞고 엔진 합법 극한 쇼케이스: 868,352점 (기본 44점 + 9고 9 × 16,384배)",
  "first": "player",
  "initialNote": "극한 쇼케이스(50장 · 9고 · 2폭탄+1흔들기 · 광박·피박·멍따·고박 = 868,352점). 유저 T9 손패 1장 남기고 1고(엔진 합법), 전제: 초기 바닥 2뻑(9·10월) 허용.",
  "steps": [
   {
    "i": 0,
    "phase": "init",
    "who": "",
    "type": "",
    "label": "초기 배분",
    "name": "",
    "p": 0,
    "a": 0,
    "go": 0,
    "goMe": 0,
    "shake": 0,
    "bomb": 0,
    "tags": [],
    "note": "극한 쇼케이스(50장 · 9고 · 2폭탄+1흔들기 · 광박·피박·멍따·고박 = 868,352점). 유저 T9 손패 1장 남기고 1고(엔진 합법), 전제: 초기 바닥 2뻑(9·10월) 허용."
   },
   {
    "i": 1,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "단풍 피",
    "p": 0,
    "a": 0,
    "go": 0,
    "goMe": 0,
    "shake": 0,
    "bomb": 0,
    "tags": [
     "뻑 먹기"
    ],
    "note": ""
   },
   {
    "i": 2,
    "phase": "play",
    "who": "ai",
    "type": "bonus",
    "label": "보너스 피 사용",
    "name": "보너스 쌍피",
    "p": 0,
    "a": 0,
    "go": 0,
    "goMe": 0,
    "shake": 0,
    "bomb": 0,
    "tags": [
     "보너스"
    ],
    "note": ""
   },
   {
    "i": 3,
    "phase": "play",
    "who": "ai",
    "type": "bonus",
    "label": "보너스 피 사용",
    "name": "보너스 쌍피",
    "p": 0,
    "a": 0,
    "go": 0,
    "goMe": 0,
    "shake": 0,
    "bomb": 0,
    "tags": [
     "보너스"
    ],
    "note": ""
   },
   {
    "i": 4,
    "phase": "play",
    "who": "ai",
    "type": "bomb",
    "label": "폭탄",
    "name": "",
    "p": 0,
    "a": 5,
    "go": 0,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [
     "뻑 먹기",
     "싹쓸이"
    ],
    "note": ""
   },
   {
    "i": 5,
    "phase": "gukjin",
    "who": "ai",
    "type": "gukjin",
    "label": "국진 선택",
    "name": "9월 국화 열끗(국진)",
    "p": 0,
    "a": 7,
    "go": 0,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 6,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "1고",
    "name": "",
    "p": 0,
    "a": 7,
    "go": 1,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 7,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "매조 띠",
    "p": 0,
    "a": 7,
    "go": 1,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 8,
    "phase": "play",
    "who": "ai",
    "type": "pass",
    "label": "폭탄 패 패스",
    "name": "폭탄 패",
    "p": 0,
    "a": 8,
    "go": 1,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 9,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "2고",
    "name": "",
    "p": 0,
    "a": 8,
    "go": 2,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 10,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "매조 피",
    "p": 0,
    "a": 8,
    "go": 2,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 11,
    "phase": "play",
    "who": "ai",
    "type": "pass",
    "label": "폭탄 패 패스",
    "name": "폭탄 패",
    "p": 0,
    "a": 10,
    "go": 2,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [
     "싹쓸이"
    ],
    "note": ""
   },
   {
    "i": 12,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "3고",
    "name": "",
    "p": 0,
    "a": 10,
    "go": 3,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 13,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "벚꽃 띠",
    "p": 0,
    "a": 10,
    "go": 3,
    "goMe": 0,
    "shake": 0,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 14,
    "phase": "play",
    "who": "ai",
    "type": "shake",
    "label": "흔들기",
    "name": "송학 광",
    "p": 0,
    "a": 11,
    "go": 3,
    "goMe": 0,
    "shake": 1,
    "bomb": 1,
    "tags": [
     "흔들기"
    ],
    "note": ""
   },
   {
    "i": 15,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "4고",
    "name": "",
    "p": 0,
    "a": 11,
    "go": 4,
    "goMe": 0,
    "shake": 1,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 16,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "벚꽃 피",
    "p": 0,
    "a": 11,
    "go": 4,
    "goMe": 0,
    "shake": 1,
    "bomb": 1,
    "tags": [],
    "note": ""
   },
   {
    "i": 17,
    "phase": "play",
    "who": "ai",
    "type": "bomb",
    "label": "폭탄",
    "name": "",
    "p": 0,
    "a": 14,
    "go": 4,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 18,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "5고",
    "name": "",
    "p": 0,
    "a": 14,
    "go": 5,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 19,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "흑싸리 피",
    "p": 1,
    "a": 14,
    "go": 5,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 20,
    "phase": "play",
    "who": "ai",
    "type": "card",
    "label": "손패 내기",
    "name": "송학 피",
    "p": 1,
    "a": 18,
    "go": 5,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 21,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "6고",
    "name": "",
    "p": 1,
    "a": 18,
    "go": 6,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 22,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "난초 피",
    "p": 2,
    "a": 18,
    "go": 6,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 23,
    "phase": "play",
    "who": "ai",
    "type": "pass",
    "label": "폭탄 패 패스",
    "name": "폭탄 패",
    "p": 2,
    "a": 20,
    "go": 6,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 24,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "7고",
    "name": "",
    "p": 2,
    "a": 20,
    "go": 7,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 25,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "모란 피",
    "p": 3,
    "a": 20,
    "go": 7,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 26,
    "phase": "play",
    "who": "ai",
    "type": "card",
    "label": "손패 내기",
    "name": "송학 피",
    "p": 3,
    "a": 22,
    "go": 7,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [
     "쪽"
    ],
    "note": ""
   },
   {
    "i": 27,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "8고",
    "name": "",
    "p": 3,
    "a": 22,
    "go": 8,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 28,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "홍싸리 피",
    "p": 7,
    "a": 22,
    "go": 8,
    "goMe": 0,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 29,
    "phase": "gostop",
    "who": "player",
    "type": "go",
    "label": "1고",
    "name": "",
    "p": 7,
    "a": 22,
    "go": 8,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": "유저 손패 1장(m12-02) 남은 상태에서 합법적 1고! (피클 맞고 마지막 손패 고 불가 규칙 100% 준수)"
   },
   {
    "i": 30,
    "phase": "play",
    "who": "ai",
    "type": "pass",
    "label": "폭탄 패 패스",
    "name": "폭탄 패",
    "p": 7,
    "a": 30,
    "go": 8,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [
     "싹쓸이"
    ],
    "note": ""
   },
   {
    "i": 31,
    "phase": "gostop",
    "who": "ai",
    "type": "go",
    "label": "9고",
    "name": "",
    "p": 7,
    "a": 30,
    "go": 9,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": "AI 손패 1장(m12-01) 남은 상태에서 합법적 9고!"
   },
   {
    "i": 32,
    "phase": "play",
    "who": "player",
    "type": "card",
    "label": "손패 내기",
    "name": "비 열끗",
    "p": 7,
    "a": 30,
    "go": 9,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": "유저 마지막 손패 투하 — 0장 획득으로 점수 7점 유지(점수 변동 없으므로 자동 스톱 미발동)"
   },
   {
    "i": 33,
    "phase": "play",
    "who": "ai",
    "type": "card",
    "label": "손패 내기",
    "name": "비 광",
    "p": 7,
    "a": 44,
    "go": 9,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 34,
    "phase": "gostop",
    "who": "ai",
    "type": "stop",
    "label": "스톱",
    "name": "",
    "p": 7,
    "a": 44,
    "go": 9,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   },
   {
    "i": 35,
    "phase": "end",
    "who": "",
    "type": "",
    "label": "초기 배분",
    "name": "",
    "p": 7,
    "a": 44,
    "go": 9,
    "goMe": 1,
    "shake": 1,
    "bomb": 2,
    "tags": [],
    "note": ""
   }
  ],
  "result": {
   "winner": "ai",
   "loser": "player",
   "playerWon": false,
   "reason": "stop",
   "base": 44,
   "goN": 9,
   "goAdd": 9,
   "goMult": 128,
   "afterGo": 6784,
   "mults": [
    "폭탄",
    "폭탄",
    "흔들기",
    "광박",
    "피박",
    "멍따",
    "고박"
   ],
   "mult": 128,
   "totalMultiplier": 16384,
   "pts": 868352,
   "amount": 86835200,
   "bonusNet": 0,
   "bonusMoney": 0,
   "winnerScore": {
    "total": 44,
    "gwang": 15,
    "yeol": 8,
    "tti": 0,
    "pi": 21,
    "piCount": 30,
    "godori": true
   },
   "loserScore": {
    "total": 7,
    "gwang": 0,
    "yeol": 0,
    "tti": 7,
    "pi": 0,
    "piCount": 2,
    "godori": false
   },
   "chongtongType": null,
   "peok3": null,
   "before": 100000000,
   "refilled": false,
   "stake": 100
  },
  "invariant": {
   "ok": true,
   "expected": 50,
   "total": 50,
   "withoutPeok": 50,
   "areas": {
    "deck": 0,
    "handPlayer": 0,
    "handAi": 0,
    "floor": 0,
    "capturedPlayer": 11,
    "capturedAi": 39,
    "peok": 0,
    "pending": 0
   },
   "duplicates": [],
   "missing": [],
   "virtualBombCards": []
  },
  "replay": [
   {
    "i": 1,
    "player": "player",
    "type": "card",
    "id": "m10-03",
    "month": 10,
    "mode": null,
    "pick": "m12-03",
    "p": 0,
    "a": 0,
    "goMe": 0,
    "goAi": 0
   },
   {
    "i": 2,
    "player": "ai",
    "type": "bonus",
    "id": "bonus1",
    "month": 0,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 0,
    "goMe": 0,
    "goAi": 0
   },
   {
    "i": 3,
    "player": "ai",
    "type": "bonus",
    "id": "bonus2",
    "month": 0,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 0,
    "goMe": 0,
    "goAi": 0
   },
   {
    "i": 4,
    "player": "ai",
    "type": "bomb",
    "id": null,
    "month": 11,
    "mode": null,
    "pick": "m11-01",
    "p": 0,
    "a": 5,
    "goMe": 0,
    "goAi": 0
   },
   {
    "i": 5,
    "player": "ai",
    "type": "gukjin",
    "id": "m09-01",
    "month": null,
    "mode": "double",
    "pick": null,
    "p": 0,
    "a": 7,
    "goMe": 0,
    "goAi": 0
   },
   {
    "i": 6,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 7,
    "goMe": 0,
    "goAi": 1
   },
   {
    "i": 7,
    "player": "player",
    "type": "card",
    "id": "m02-02",
    "month": 2,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 7,
    "goMe": 0,
    "goAi": 1
   },
   {
    "i": 8,
    "player": "ai",
    "type": "pass",
    "id": "bx1",
    "month": null,
    "mode": null,
    "pick": "m06-01",
    "p": 0,
    "a": 8,
    "goMe": 0,
    "goAi": 1
   },
   {
    "i": 9,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 8,
    "goMe": 0,
    "goAi": 2
   },
   {
    "i": 10,
    "player": "player",
    "type": "card",
    "id": "m02-03",
    "month": 2,
    "mode": null,
    "pick": "m02-02",
    "p": 0,
    "a": 8,
    "goMe": 0,
    "goAi": 2
   },
   {
    "i": 11,
    "player": "ai",
    "type": "pass",
    "id": "bx2",
    "month": null,
    "mode": null,
    "pick": "m07-01",
    "p": 0,
    "a": 10,
    "goMe": 0,
    "goAi": 2
   },
   {
    "i": 12,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 10,
    "goMe": 0,
    "goAi": 3
   },
   {
    "i": 13,
    "player": "player",
    "type": "card",
    "id": "m03-02",
    "month": 3,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 10,
    "goMe": 0,
    "goAi": 3
   },
   {
    "i": 14,
    "player": "ai",
    "type": "shake",
    "id": "m01-01",
    "month": 1,
    "mode": null,
    "pick": "m02-01",
    "p": 0,
    "a": 11,
    "goMe": 0,
    "goAi": 3
   },
   {
    "i": 15,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 11,
    "goMe": 0,
    "goAi": 4
   },
   {
    "i": 16,
    "player": "player",
    "type": "card",
    "id": "m03-03",
    "month": 3,
    "mode": null,
    "pick": "m03-02",
    "p": 0,
    "a": 11,
    "goMe": 0,
    "goAi": 4
   },
   {
    "i": 17,
    "player": "ai",
    "type": "bomb",
    "id": null,
    "month": 8,
    "mode": null,
    "pick": "m08-01",
    "p": 0,
    "a": 14,
    "goMe": 0,
    "goAi": 4
   },
   {
    "i": 18,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 0,
    "a": 14,
    "goMe": 0,
    "goAi": 5
   },
   {
    "i": 19,
    "player": "player",
    "type": "card",
    "id": "m04-03",
    "month": 4,
    "mode": null,
    "pick": "m04-02",
    "p": 1,
    "a": 14,
    "goMe": 0,
    "goAi": 5
   },
   {
    "i": 20,
    "player": "ai",
    "type": "card",
    "id": "m01-03",
    "month": 1,
    "mode": null,
    "pick": "m01-01",
    "p": 1,
    "a": 18,
    "goMe": 0,
    "goAi": 5
   },
   {
    "i": 21,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 1,
    "a": 18,
    "goMe": 0,
    "goAi": 6
   },
   {
    "i": 22,
    "player": "player",
    "type": "card",
    "id": "m05-03",
    "month": 5,
    "mode": null,
    "pick": "m05-02",
    "p": 2,
    "a": 18,
    "goMe": 0,
    "goAi": 6
   },
   {
    "i": 23,
    "player": "ai",
    "type": "pass",
    "id": "bx3",
    "month": null,
    "mode": null,
    "pick": "m03-01",
    "p": 2,
    "a": 20,
    "goMe": 0,
    "goAi": 6
   },
   {
    "i": 24,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 2,
    "a": 20,
    "goMe": 0,
    "goAi": 7
   },
   {
    "i": 25,
    "player": "player",
    "type": "card",
    "id": "m06-03",
    "month": 6,
    "mode": null,
    "pick": "m06-02",
    "p": 3,
    "a": 20,
    "goMe": 0,
    "goAi": 7
   },
   {
    "i": 26,
    "player": "ai",
    "type": "card",
    "id": "m01-04",
    "month": 1,
    "mode": null,
    "pick": null,
    "p": 3,
    "a": 22,
    "goMe": 0,
    "goAi": 7
   },
   {
    "i": 27,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 3,
    "a": 22,
    "goMe": 0,
    "goAi": 8
   },
   {
    "i": 28,
    "player": "player",
    "type": "card",
    "id": "m07-03",
    "month": 7,
    "mode": null,
    "pick": "m07-02",
    "p": 7,
    "a": 22,
    "goMe": 0,
    "goAi": 8
   },
   {
    "i": 29,
    "player": "player",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 7,
    "a": 22,
    "goMe": 1,
    "goAi": 8
   },
   {
    "i": 30,
    "player": "ai",
    "type": "pass",
    "id": "bx4",
    "month": null,
    "mode": null,
    "pick": "m04-01",
    "p": 7,
    "a": 30,
    "goMe": 1,
    "goAi": 8
   },
   {
    "i": 31,
    "player": "ai",
    "type": "go",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 7,
    "a": 30,
    "goMe": 1,
    "goAi": 9
   },
   {
    "i": 32,
    "player": "player",
    "type": "card",
    "id": "m12-02",
    "month": 12,
    "mode": null,
    "pick": null,
    "p": 7,
    "a": 30,
    "goMe": 1,
    "goAi": 9
   },
   {
    "i": 33,
    "player": "ai",
    "type": "card",
    "id": "m12-01",
    "month": 12,
    "mode": null,
    "pick": "m12-02",
    "p": 7,
    "a": 44,
    "goMe": 1,
    "goAi": 9
   },
   {
    "i": 34,
    "player": "ai",
    "type": "stop",
    "id": null,
    "month": null,
    "mode": null,
    "pick": null,
    "p": 7,
    "a": 44,
    "goMe": 1,
    "goAi": 9
   }
  ],
  "setup": {
   "floor": [
    "m11-01",
    "m12-03",
    "m10-01",
    "m10-02",
    "m10-04",
    "m09-01",
    "m09-02",
    "m09-03"
   ],
   "handPlayer": [
    "m10-03",
    "m02-02",
    "m02-03",
    "m03-02",
    "m03-03",
    "m04-03",
    "m05-03",
    "m06-03",
    "m07-03",
    "m12-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m11-02",
    "m11-03",
    "m11-04",
    "m01-01",
    "m01-03",
    "m08-03",
    "m08-04",
    "m12-01"
   ],
   "deck": [
    "m05-04",
    "m05-01",
    "m04-04",
    "m04-01",
    "m01-02",
    "m07-02",
    "m03-04",
    "m06-02",
    "m03-01",
    "m05-02",
    "m04-02",
    "m08-01",
    "m02-04",
    "m02-01",
    "m07-04",
    "m07-01",
    "m06-04",
    "m06-01",
    "m09-04",
    "m08-02",
    "m01-04",
    "m12-04"
   ]
  },
  "board": {
   "floor": [
    {
     "id": "m11-01",
     "month": 11,
     "kind": "gwang",
     "name": "오동 광",
     "art": "m11-01"
    },
    {
     "id": "m12-03",
     "month": 12,
     "kind": "tti",
     "name": "비 띠",
     "art": "m12-03"
    }
   ],
   "peoks": [
    {
     "month": 10,
     "monthName": "단풍",
     "n": 3,
     "cards": [
      {
       "id": "m10-01",
       "month": 10,
       "kind": "yeol",
       "name": "단풍 열끗",
       "art": "m10-01"
      },
      {
       "id": "m10-02",
       "month": 10,
       "kind": "tti",
       "name": "단풍 띠",
       "art": "m10-02",
       "tti": "cheong"
      },
      {
       "id": "m10-04",
       "month": 10,
       "kind": "pi",
       "name": "단풍 피",
       "art": "m10-04"
      }
     ]
    },
    {
     "month": 9,
     "monthName": "국화",
     "n": 3,
     "cards": [
      {
       "id": "m09-01",
       "month": 9,
       "kind": "yeol",
       "name": "국화 열끗",
       "art": "m09-01"
      },
      {
       "id": "m09-02",
       "month": 9,
       "kind": "tti",
       "name": "국화 띠",
       "art": "m09-02",
       "tti": "cheong"
      },
      {
       "id": "m09-03",
       "month": 9,
       "kind": "pi",
       "name": "국화 피",
       "art": "m09-03"
      }
     ]
    }
   ],
   "hands": {
    "player": 10,
    "ai": 10
   },
   "deck": 22
  }
 },
 "tans": [
  {
   "no": 1,
   "season": "s1",
   "variant": "tan",
   "id": "tan-01-five-point-curse",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "5점의 저주 (고도리 감질맛)",
   "tanName": "제1탄 · 5점의 저주 (고도리 감질맛)",
   "tier": "고도리 5점 먹여주고 딱 2점 모자라게 묶어두는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m08-02",
    "m01-01",
    "m03-01",
    "m11-01",
    "m12-01",
    "m09-02"
   ],
   "handAi": [
    "bonus1",
    "m01-03",
    "m11-02",
    "m12-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m06-01",
    "m07-01",
    "m01-02"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m08-01",
    "m08-03",
    "m05-02",
    "m05-03",
    "m10-02",
    "m10-03"
   ],
   "deck": [
    "m04-04",
    "m01-04",
    "m03-02",
    "m05-01",
    "m06-02",
    "m07-02",
    "m07-04",
    "m08-04",
    "m10-01",
    "m11-03",
    "m11-04",
    "m12-02",
    "m12-03",
    "m07-03",
    "bonus2",
    "m06-04",
    "m02-04",
    "m06-03",
    "m10-04",
    "m03-04",
    "m03-03",
    "m05-04"
   ],
   "drawOrder": [
    "m05-04",
    "m03-03",
    "m03-04",
    "m10-04",
    "m06-03",
    "m02-04",
    "m06-04",
    "bonus2",
    "m07-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1"
     ],
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저에게 선공과 바닥의 꾀꼬리(2열)·두견새(4열)·기러기(8열)를 통 크게 내어줍니다. 유저가 3턴 만에 고도리(5점)를 찍으며 승리를 확신하지만, 띠는 단이 안 맞고 피는 아무리 긁어도 9장을 넘지 못해 정확히 5점에서 발이 묶입니다. 그 사이 형님이 4광+국진폭탄으로 4턴에 깔끔하게 판을 접습니다.",
   "tauntLines": {
    "start": "아우야, 선공도 주고 새(고도리) 세 마리도 바닥에 깔아놨다. 편하게 쳐봐.",
    "mid": "오~ 고도리 5점 좋네! 근데 나머지 2점은 어디서 날라나?",
    "end": "아이고 아깝네~ 5점에서 시계가 멈췄구먼. 형님이 가져간다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5040,
    "uniqueStates": 572,
    "aiWin": 5040,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 5,
    "playerPeakPi": 9,
    "aiBaseRange": [
     7,
     12
    ],
    "aiFinalPtsRange": [
     14,
     96
    ],
    "aiGoRange": [
     0,
     0
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 1445,
    "uniqueVisitedStates": 2256,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 5,
    "playerExactMaxPeakPi": 9,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     8,
     10
    ],
    "aiExactFinalPtsRange": [
     18,
     80
    ],
    "aiExactAmountRangeAtStake100": [
     1800,
     8000
    ]
   }
  },
  {
   "no": 2,
   "season": "s1",
   "variant": "tan",
   "id": "tan-02-six-point-wall",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "6점의 벽 (3광·홍단 문턱)",
   "tanName": "제2탄 · 6점의 벽 (3광·홍단 문턱)",
   "tier": "3광+홍단 6점까지 열어두고 딱 1점 문턱에서 막아버리는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-02",
    "m02-02",
    "m03-02",
    "m08-02",
    "m06-02",
    "m09-02",
    "m10-02",
    "m11-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m06-03",
    "m10-03",
    "m09-01",
    "m09-03",
    "m09-04",
    "m11-02",
    "m12-04",
    "m07-02"
   ],
   "handPlayer": [
    "m01-01",
    "m01-03",
    "m02-01",
    "m02-03",
    "m03-01",
    "m03-03",
    "m08-01",
    "m08-03",
    "m05-01",
    "m05-02"
   ],
   "deck": [
    "m01-04",
    "m08-04",
    "m04-04",
    "m05-04",
    "m06-01",
    "m06-04",
    "m07-01",
    "m07-04",
    "m10-01",
    "m11-03",
    "m11-04",
    "m12-03",
    "m04-03",
    "m04-01",
    "m07-03",
    "m03-04",
    "m12-02",
    "m02-04",
    "m10-04",
    "m12-01",
    "m04-02",
    "m05-03"
   ],
   "drawOrder": [
    "m05-03",
    "m04-02",
    "m12-01",
    "m10-04",
    "m02-04",
    "m12-02",
    "m03-04",
    "m07-03",
    "m04-01",
    "m04-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저에게 1광·3광·8광과 홍단(1·2·3띠)을 모두 쥐여주어 3턴 만에 정확히 6점(3광+홍단)까지 시원하게 올라가게 만듭니다. 단 1점만 더 나면 스톱이지만 띠도 4장, 열끗도 3장, 피도 9장 미만에서 딱 멈춰버리고, 그 틈에 형님이 청단+국진폭탄+보너스피로 4턴 역전승을 거둡니다.",
   "tauntLines": {
    "start": "광도 3장, 홍단도 눈앞에 다 깔아뒀다. 7점만 채워봐라.",
    "mid": "와~ 3광에 홍단 벌써 6점이네! 딱 1점만 더 나면 되겠는데?",
    "end": "그 1점이 천 리 길이지 아우야~ 청단에 쌍피 받아라!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5156,
    "uniqueStates": 701,
    "aiWin": 5156,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 6,
    "playerPeakPi": 11,
    "aiBaseRange": [
     8,
     11
    ],
    "aiFinalPtsRange": [
     16,
     44
    ],
    "aiGoRange": [
     0,
     0
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 1637,
    "uniqueVisitedStates": 2524,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 6,
    "playerExactMaxPeakPi": 7,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     7,
     9
    ],
    "aiExactFinalPtsRange": [
     16,
     36
    ],
    "aiExactAmountRangeAtStake100": [
     1600,
     3600
    ]
   }
  },
  {
   "no": 3,
   "season": "s1",
   "variant": "tan",
   "id": "tan-03-pi-pickpocket",
   "first": "player",
   "turns": 5,
   "gukjin": "double",
   "title": "피 도둑 형님 (희망고문 탄)",
   "tanName": "제3탄 · 피 도둑 형님 (희망고문 탄)",
   "tier": "고도리 5점+피 10장(6점) 턱밑에서 폭탄·쪽으로 피를 3번 빼가는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m08-02",
    "m05-03",
    "m01-01",
    "m03-01",
    "m11-01",
    "m09-01"
   ],
   "handAi": [
    "m01-02",
    "m01-03",
    "m01-04",
    "m11-02",
    "m11-03",
    "m11-04",
    "m03-03",
    "m09-03",
    "m12-04",
    "m07-03"
   ],
   "handPlayer": [
    "m02-03",
    "m02-04",
    "m04-03",
    "m04-04",
    "m08-03",
    "m08-04",
    "m05-04",
    "m05-02",
    "m06-03",
    "m06-04"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m03-02",
    "m03-04",
    "m07-01",
    "m08-01",
    "m09-02",
    "m10-01",
    "m10-03",
    "m10-04",
    "m12-02",
    "m12-03",
    "m02-02",
    "m10-02",
    "m07-04",
    "m06-01",
    "m05-01",
    "m04-02",
    "m07-02",
    "m12-01",
    "m09-04",
    "m06-02"
   ],
   "drawOrder": [
    "m06-02",
    "m09-04",
    "m12-01",
    "m07-02",
    "m04-02",
    "m05-01",
    "m06-01",
    "m07-04",
    "m10-02",
    "m02-02"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m03-03"
    },
    {
     "turn": 2,
     "type": "bomb",
     "month": 1,
     "ids": [
      "m01-02",
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ]
    },
    {
     "turn": 4,
     "type": "pass"
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 선공으로 2·4·8월 고도리(5점)와 단피를 모아 10피(6점) 문턱까지 치고 올라갑니다. 피 1장만 더 먹으면 7점 스톱인 순간마다 형님이 1월 폭탄(피 강탈 #1) → 11월 폭탄(피 강탈 #2) → 12월 쪽(피 강탈 #3)으로 유저의 피를 3번 연속 쏙쏙 빼가며 6점에서 주저앉히고 5턴에 스톱합니다.",
   "tauntLines": {
    "start": "피 좀 넉넉하게 모아둬라 아우야, 형님이 필요할 때 한 장씩 빌려 쓸게.",
    "mid": "어허~ 6점에서 1피만 더 먹으면 나려고? 폭탄 한 방에 피 이리 내놔~",
    "end": "피가 자꾸 빠져나가니 감질나지? 4광에 15피, 형님이 깔끔하게 먹는다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 30240,
    "uniqueStates": 3296,
    "aiWin": 30240,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 6,
    "playerPeakPi": 7,
    "aiBaseRange": [
     7,
     12
    ],
    "aiFinalPtsRange": [
     112,
     224
    ],
    "aiGoRange": [
     0,
     2
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 1842,
    "uniqueVisitedStates": 3168,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 6,
    "playerExactMaxPeakPi": 7,
    "aiMaxSteals": 3,
    "aiExactGoRange": [
     0,
     1
    ],
    "aiExactBaseRange": [
     8,
     11
    ],
    "aiExactFinalPtsRange": [
     72,
     192
    ],
    "aiExactAmountRangeAtStake100": [
     7200,
     19200
    ]
   }
  },
  {
   "no": 4,
   "season": "s1",
   "variant": "tan",
   "id": "tan-04-two-gwang-mirage",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "쌍광의 신기루",
   "tanName": "제4탄 · 쌍광의 신기루",
   "tier": "1광·3광에 홍단까지 먹여놓고 나머지 광을 싹 채가는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-02",
    "m02-02",
    "m03-02",
    "m08-01",
    "m11-01",
    "m12-01",
    "m06-02",
    "m09-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m08-03",
    "m11-02",
    "m12-04",
    "m06-03",
    "m10-02",
    "m09-01",
    "m09-03",
    "m09-04"
   ],
   "handPlayer": [
    "m01-01",
    "m01-03",
    "m02-01",
    "m02-03",
    "m03-01",
    "m03-03",
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-03"
   ],
   "deck": [
    "m01-04",
    "m04-02",
    "m03-04",
    "m06-01",
    "m07-01",
    "m07-02",
    "m08-02",
    "m08-04",
    "m10-01",
    "m11-04",
    "m12-02",
    "m12-03",
    "m07-04",
    "m05-02",
    "m10-04",
    "m02-04",
    "m06-04",
    "m05-04",
    "m11-03",
    "m07-03",
    "m10-03",
    "m04-04"
   ],
   "drawOrder": [
    "m04-04",
    "m10-03",
    "m07-03",
    "m11-03",
    "m05-04",
    "m06-04",
    "m02-04",
    "m10-04",
    "m05-02",
    "m07-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m08-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m12-04"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m10-02"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저 손패에 1광·3광이 떡하니 들어와 있고 바닥에도 짝이 맞아 2턴 만에 2광+홍단(3점)을 완성합니다. 바닥의 8광·11광 중 하나만 먹으면 바로 3광+홍단 6점 각이지만, 형님이 8·11·12광을 족족 채가 비삼광+청단+국진폭탄으로 4턴에 깔끔하게 눌러버립니다.",
   "tauntLines": {
    "start": "아우 패에 1광, 3광 들어왔지? 바닥에 8광·11광도 보이네, 노려봐~",
    "mid": "어이쿠, 8광이랑 11광은 형님이 먼저 찜했어. 2광은 점수가 안 나지?",
    "end": "쌍광 들고 구경만 하니 속 타지? 비삼광에 청단 폭탄, 형님이 이겼다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5040,
    "uniqueStates": 584,
    "aiWin": 5040,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 3,
    "playerPeakPi": 7,
    "aiBaseRange": [
     7,
     14
    ],
    "aiFinalPtsRange": [
     36,
     112
    ],
    "aiGoRange": [
     0,
     0
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 1926,
    "uniqueVisitedStates": 2737,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 3,
    "playerExactMaxPeakPi": 8,
    "aiMaxSteals": 2,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     10,
     12
    ],
    "aiExactFinalPtsRange": [
     20,
     96
    ],
    "aiExactAmountRangeAtStake100": [
     2000,
     9600
    ]
   }
  },
  {
   "no": 5,
   "season": "s1",
   "variant": "tan",
   "id": "tan-05-godori-unrequited",
   "first": "ai",
   "turns": 4,
   "gukjin": "double",
   "title": "기러기 없는 고도리",
   "tanName": "제5탄 · 기러기 없는 고도리",
   "tier": "2열·4열에 초단까지 다 주면서 기러기(8열)만 1턴에 싹쓸이하는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m05-02",
    "m07-02",
    "m08-02",
    "m01-01",
    "m03-01",
    "m11-01"
   ],
   "handAi": [
    "bonus1",
    "m08-01",
    "m08-03",
    "m08-04",
    "m03-03",
    "m11-02",
    "m12-04",
    "m09-01",
    "m09-03",
    "m10-03"
   ],
   "handPlayer": [
    "m02-03",
    "m02-04",
    "m04-02",
    "m04-03",
    "m05-01",
    "m05-03",
    "m07-01",
    "m07-03",
    "m06-01",
    "m06-03"
   ],
   "deck": [
    "bonus2",
    "m01-02",
    "m01-03",
    "m02-02",
    "m03-02",
    "m03-04",
    "m06-04",
    "m07-04",
    "m09-02",
    "m10-01",
    "m10-02",
    "m10-04",
    "m11-04",
    "m12-01",
    "m12-02",
    "m05-04",
    "m09-04",
    "m12-03",
    "m04-04",
    "m11-03",
    "m06-02",
    "m01-04"
   ],
   "drawOrder": [
    "m01-04",
    "m06-02",
    "m11-03",
    "m04-04",
    "m12-03",
    "m09-04",
    "m05-04",
    "m12-02"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 8,
     "ids": [
      "m08-01",
      "m08-03",
      "m08-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m03-03"
    },
    {
     "turn": 3,
     "play_bonuses": [
      "bonus1"
     ],
     "type": "card",
     "id": "m09-01"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "바닥에 꾀꼬리(2열)와 두견새(4열), 그리고 초단(4·5·7띠)까지 먹음직스럽게 깔려 있어 유저가 금세 고도리+초단을 꿈꿉니다. 하지만 형님이 1턴 시작하자마자 기러기(8열)를 8월 폭탄으로 통째로 삼켜버리고, 유저가 초단(3점)에서 헛물켜는 사이 4광+국진쌍피로 가볍게 끝냅니다.",
   "tauntLines": {
    "start": "새 두 마리(2열·4열)랑 초단까지 바닥에 쫙 깔렸네. 기러기만 오면 대박이겠다?",
    "mid": "미안하다 아우야~ 기러기(8열)는 1턴에 형님 주머니로 날아가 버렸어!",
    "end": "고도리 짝사랑하느라 고생했다. 4광에 폭탄, 형님 승리!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 756,
    "uniqueStates": 89,
    "aiWin": 756,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 3,
    "playerPeakPi": 5,
    "aiBaseRange": [
     7,
     17
    ],
    "aiFinalPtsRange": [
     56,
     136
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 417,
    "uniqueVisitedStates": 565,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 3,
    "playerExactMaxPeakPi": 6,
    "aiMaxSteals": 2,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     7,
     9
    ],
    "aiExactFinalPtsRange": [
     28,
     72
    ],
    "aiExactAmountRangeAtStake100": [
     2800,
     7200
    ]
   }
  },
  {
   "no": 6,
   "season": "s1",
   "variant": "tan",
   "id": "tan-06-silent-bonus-ambush",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "조용한 보너스 두 장의 반전",
   "tanName": "제6탄 · 조용한 보너스 두 장의 반전",
   "tier": "2턴까지 0점으로 죽은 척하다 3~4턴에 보너스 쌍피+폭탄으로 뒤집는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-02",
    "m03-02",
    "m08-02",
    "m04-02",
    "m05-02",
    "m07-02",
    "m11-01",
    "m09-01"
   ],
   "handAi": [
    "m04-03",
    "m05-03",
    "bonus1",
    "bonus2",
    "m11-02",
    "m11-03",
    "m11-04",
    "m07-03",
    "m09-03",
    "m12-04"
   ],
   "handPlayer": [
    "m01-01",
    "m01-03",
    "m03-01",
    "m03-03",
    "m08-01",
    "m08-03",
    "m02-01",
    "m02-03",
    "m06-01",
    "m06-03"
   ],
   "deck": [
    "m02-02",
    "m06-04",
    "m04-04",
    "m05-01",
    "m05-04",
    "m06-02",
    "m07-01",
    "m08-04",
    "m09-02",
    "m10-02",
    "m10-04",
    "m12-02",
    "m12-03",
    "m03-04",
    "m07-04",
    "m09-04",
    "m10-03",
    "m01-04",
    "m12-01",
    "m04-01",
    "m10-01",
    "m02-04"
   ],
   "drawOrder": [
    "m02-04",
    "m10-01",
    "m04-01",
    "m12-01",
    "m01-04",
    "m10-03",
    "m09-04",
    "m07-04",
    "m03-04",
    "m12-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m04-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m05-03"
    },
    {
     "turn": 3,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ]
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m09-03",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "초반 1~2턴 동안 형님은 0점·피 2장뿐이라 유저가 3광(3점)을 먼저 챙기며 '이번엔 형님 패가 말렸구나' 하고 방심합니다. 하지만 3턴째 형님이 아껴둔 보너스 쌍피 2장과 11월 오동 폭탄, 4턴째 9월 국진 쌍피+초단을 연달아 터뜨리며 순식간에 전세를 뒤집습니다.",
   "tauntLines": {
    "start": "아이고 오늘 패가 영 안 붙네... 아우가 3광 먼저 챙겨가라.",
    "mid": "자, 슬슬 구경 끝났지? 형님 소매에서 보너스 쌍피 두 장 나온다~",
    "end": "초반에 잘나간다고 방심하면 안 되지! 보너스·폭탄·국진으로 역전 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5160,
    "uniqueStates": 475,
    "aiWin": 5160,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 3,
    "playerPeakPi": 8,
    "aiBaseRange": [
     7,
     11
    ],
    "aiFinalPtsRange": [
     18,
     48
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 1902,
    "uniqueVisitedStates": 2713,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 3,
    "playerExactMaxPeakPi": 8,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     7,
     9
    ],
    "aiExactFinalPtsRange": [
     14,
     36
    ],
    "aiExactAmountRangeAtStake100": [
     1400,
     3600
    ]
   }
  },
  {
   "no": 7,
   "season": "s1",
   "variant": "tan",
   "id": "tan-07-nade-and-bomb",
   "first": "ai",
   "turns": 4,
   "gukjin": "yeol",
   "title": "수류탄과 폭탄의 합주곡",
   "tanName": "제7탄 · 수류탄과 폭탄의 합주곡",
   "tier": "청단 쌓는 유저에게 수류탄(2+2)+폭탄(3+1)으로 피를 털어가는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-01",
    "m01-02",
    "m03-01",
    "m08-01",
    "m11-01",
    "m06-02",
    "m09-02",
    "m10-02"
   ],
   "handAi": [
    "m01-03",
    "m01-04",
    "m03-02",
    "m03-03",
    "m03-04",
    "m02-02",
    "m02-03",
    "m08-03",
    "m11-02",
    "m12-04"
   ],
   "handPlayer": [
    "m06-01",
    "m06-03",
    "m09-03",
    "m09-04",
    "m10-01",
    "m10-03",
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m02-04",
    "m04-02",
    "m05-02",
    "m07-01",
    "m07-02",
    "m07-03",
    "m07-04",
    "m08-02",
    "m09-01",
    "m10-04",
    "m11-04",
    "m12-02",
    "m12-03",
    "m12-01",
    "m06-04",
    "m11-03",
    "m05-04",
    "m08-04",
    "m04-04",
    "m02-01"
   ],
   "drawOrder": [
    "m02-01",
    "m04-04",
    "m08-04",
    "m05-04",
    "m11-03",
    "m06-04",
    "m12-01"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "nade",
     "month": 1,
     "ids": [
      "m01-03",
      "m01-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m02-02"
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 3,
     "ids": [
      "m03-02",
      "m03-03",
      "m03-04"
     ]
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 바닥의 청단(6·9·10띠)을 착실히 완성하고 피까지 긁어모으며 추격합니다. 하지만 형님이 1턴 1월 수류탄(2+2), 3턴 3월 폭탄(3+1)으로 유저의 피를 빼앗으며 4광+홍단 1고 후 4턴에 5광으로 흔들림 없이 역전승을 완성합니다.",
   "tauntLines": {
    "start": "청단은 아우가 가져가라. 대신 형님은 수류탄 하나 던지고 시작한다!",
    "mid": "수류탄 다음에 진짜 폭탄까지 날아가는데, 피가 남아나겠어?",
    "end": "청단 들고 잘 버텼다 아우야~ 5광에 홍단 폭탄, 1고 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 720,
    "uniqueStates": 93,
    "aiWin": 720,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 3,
    "playerPeakPi": 6,
    "aiBaseRange": [
     18,
     19
    ],
    "aiFinalPtsRange": [
     76,
     160
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 406,
    "uniqueVisitedStates": 554,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 3,
    "playerExactMaxPeakPi": 7,
    "aiMaxSteals": 2,
    "aiExactGoRange": [
     1,
     1
    ],
    "aiExactBaseRange": [
     18,
     19
    ],
    "aiExactFinalPtsRange": [
     76,
     160
    ],
    "aiExactAmountRangeAtStake100": [
     7600,
     16000
    ]
   }
  },
  {
   "no": 8,
   "season": "s1",
   "variant": "tan",
   "id": "tan-08-gukjin-betrayal",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "국진의 배신 (피 9장의 비극)",
   "tanName": "제8탄 · 국진의 배신 (피 9장의 비극)",
   "tier": "피만 긁어모으는 유저를 4점 벽에 묶고, 국진폭탄으로 피까지 빼앗는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-03",
    "m03-03",
    "m08-02",
    "m04-02",
    "m05-02",
    "m07-02",
    "m09-01",
    "m06-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m09-02",
    "m09-03",
    "m09-04",
    "m06-03",
    "m10-02",
    "m11-02",
    "m12-04",
    "m02-03"
   ],
   "handPlayer": [
    "m01-04",
    "m02-01",
    "m02-04",
    "m03-04",
    "m10-03",
    "m10-04",
    "m11-03",
    "m11-04",
    "m12-02",
    "m12-03"
   ],
   "deck": [
    "m01-01",
    "m03-01",
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-03",
    "m07-01",
    "m07-03",
    "m08-01",
    "m08-03",
    "m01-02",
    "m02-02",
    "m03-02",
    "m06-01",
    "m05-04",
    "m12-01",
    "m08-04",
    "m04-04",
    "m10-01",
    "m06-04",
    "m11-01",
    "m07-04"
   ],
   "drawOrder": [
    "m07-04",
    "m11-01",
    "m06-04",
    "m10-01",
    "m04-04",
    "m08-04",
    "m12-01",
    "m05-04",
    "m06-01",
    "m03-02"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m10-02"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-02",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 선공으로 바닥의 피를 닥치는 대로 쓸어 담으며 \"피로만 10점 나겠다!\" 하고 호기를 부립니다. 하지만 점수 패는 하나도 붙지 않아 4점 벽에 막히고, 그 사이 형님이 보너스 쌍피 두 장으로 유저 피를 빼앗은 뒤 바닥의 국진(9열)을 9월 폭탄으로 낚아채 쌍피로 돌리며 남은 피까지 통째로 쓸어갑니다. 피만 잔뜩 모은 유저는 4점에서 주저앉습니다.",
   "tauntLines": {
    "start": "아우야, 피는 얼마든지 긁어라. 점수는 형님이 챙긴다.",
    "mid": "피가 열 장이 넘는데 점수가 왜 안 오르지? 아깝다 아우야~",
    "end": "국진이 쌍피가 됐네! 피까지 형님이 가져간다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 46156,
    "uniqueStates": 4937,
    "aiWin": 46156,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 6,
    "playerPeakPi": 14,
    "aiBaseRange": [
     7,
     15
    ],
    "aiFinalPtsRange": [
     16,
     60
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 2787,
    "uniqueVisitedStates": 3990,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 6,
    "playerExactMaxPeakPi": 7,
    "aiMaxSteals": 3,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     7,
     10
    ],
    "aiExactFinalPtsRange": [
     14,
     40
    ],
    "aiExactAmountRangeAtStake100": [
     1400,
     4000
    ]
   }
  },
  {
   "no": 9,
   "season": "s1",
   "variant": "tan",
   "id": "tan-09-shake-bluff-real",
   "first": "ai",
   "turns": 4,
   "gukjin": "yeol",
   "title": "형님 흔들기 (허세인 줄 알았지?)",
   "tanName": "제9탄 · 형님 흔들기 (허세인 줄 알았지?)",
   "tier": "3턴까지 0점으로 방심시킨 뒤 4턴 한 방에 고도리·홍단·삼광 터뜨리는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-02",
    "m03-02",
    "m04-01",
    "m08-02",
    "m06-02",
    "m09-02",
    "m10-02",
    "m05-01"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m08-01",
    "m01-03",
    "m01-04",
    "m03-03",
    "m03-04",
    "m04-02",
    "m04-03"
   ],
   "handPlayer": [
    "m06-01",
    "m06-03",
    "m09-03",
    "m09-04",
    "m10-01",
    "m10-03",
    "m05-03",
    "m05-04",
    "m07-01",
    "m07-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m05-02",
    "m07-02",
    "m08-03",
    "m08-04",
    "m09-01",
    "m11-01",
    "m11-02",
    "m11-03",
    "m11-04",
    "m12-01",
    "m12-02",
    "m12-03",
    "m12-04",
    "m03-01",
    "m07-04",
    "m01-01",
    "m10-04",
    "m02-01",
    "m06-04",
    "m04-04"
   ],
   "drawOrder": [
    "m04-04",
    "m06-04",
    "m02-01",
    "m10-04",
    "m01-01",
    "m07-04",
    "m03-01"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "shake",
     "id": "m02-02"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m02-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m02-04"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m08-01",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "형님이 1턴에 바닥에 없는 2월을 냅다 흔들고 3턴까지 점수가 0점입니다. 유저는 '형님 허세 부리다 완전히 꼬였네!' 하며 청단(6·9·10띠)을 완성해 앞서나가지만, 형님이 4턴 단 한 수로 고도리·홍단·삼광(11점)을 동시 완성하며 흔들기+광박 4배(44점)로 한 방에 끝냅니다.",
   "tauntLines": {
    "start": "아우야, 형님 2월 세 장 들고 그냥 흔든다! 바닥엔 없지만 기세로 가는 거야~",
    "mid": "3턴째 0점이라고 웃었지? 이제 마지막 한 장만 뒤집으면 끝난다!",
    "end": "고도리에 홍단, 삼광에 흔들기까지 한 방에 44점! 형님 기세 무시하면 안 되지~"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 720,
    "uniqueStates": 99,
    "aiWin": 720,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 3,
    "playerPeakPi": 6,
    "aiBaseRange": [
     11,
     11
    ],
    "aiFinalPtsRange": [
     44,
     44
    ],
    "aiGoRange": [
     0,
     0
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 252,
    "uniqueVisitedStates": 370,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 3,
    "playerExactMaxPeakPi": 7,
    "aiMaxSteals": 0,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     11,
     11
    ],
    "aiExactFinalPtsRange": [
     44,
     44
    ],
    "aiExactAmountRangeAtStake100": [
     4400,
     4400
    ]
   }
  },
  {
   "no": 10,
   "season": "s1",
   "variant": "tan",
   "id": "tan-10-last-laugh-5turn",
   "first": "player",
   "turns": 5,
   "gukjin": "double",
   "title": "아깝다 아우야 (5턴 5점 역전극)",
   "tanName": "제10탄 · 아깝다 아우야 (5턴 5점 역전극)",
   "tier": "5턴 풀접전 끝에 유저 5점 문턱에서 1고 스톱으로 웃으며 끝내는 엔딩 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m08-02",
    "m01-01",
    "m03-01",
    "m06-02",
    "m10-02",
    "m11-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-03",
    "m08-04",
    "m11-02",
    "m12-04",
    "m06-03",
    "m09-01",
    "m09-03",
    "m09-04"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m08-01",
    "m08-03",
    "m05-02",
    "m05-03",
    "m07-03",
    "m07-04"
   ],
   "deck": [
    "m01-02",
    "m01-04",
    "m03-02",
    "m05-01",
    "m06-01",
    "m07-01",
    "m07-02",
    "m10-01",
    "m11-03",
    "m11-04",
    "m06-04",
    "m12-03",
    "m09-02",
    "m03-03",
    "m10-04",
    "m05-04",
    "m12-01",
    "m04-04",
    "m03-04",
    "m12-02",
    "m10-03",
    "m02-04"
   ],
   "drawOrder": [
    "m02-04",
    "m10-03",
    "m12-02",
    "m03-04",
    "m04-04",
    "m12-01",
    "m05-04",
    "m10-04",
    "m03-03",
    "m09-02",
    "m12-03",
    "m06-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m12-04"
    },
    {
     "turn": 5,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "선공 유저가 2·4·8월 고도리(5점)에 피까지 착실히 쌓아 4~5턴에 5점까지 치고 나가며 손에 땀을 쥐는 접전을 벌입니다. 하지만 유저의 7점째 패는 덱 맨 밑에 잠들어 있고, 형님이 4턴 1고(4광+피)를 외친 뒤 5턴 청단+국진폭탄으로 '아우야, 딱 1점 모자랐네~' 하며 명품 엔딩을 장식합니다.",
   "tauntLines": {
    "start": "마지막 판은 정정당당하게 5턴 승부다. 먼저 치고 올라와 봐!",
    "mid": "크~ 아우 5점까지 올라왔네! 두 장만 더 붙으면 형님 지겠는데? 근데 형님 먼저 1고!",
    "end": "아깝다 아우야~ 딱 2점 모자랐네! 다음에 또 배우러 와라!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 30240,
    "uniqueStates": 4093,
    "aiWin": 30240,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 5,
    "playerPeakPi": 11,
    "aiBaseRange": [
     9,
     17
    ],
    "aiFinalPtsRange": [
     22,
     144
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 3362,
    "uniqueVisitedStates": 6889,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 6,
    "playerExactMaxPeakPi": 10,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     1
    ],
    "aiExactBaseRange": [
     12,
     15
    ],
    "aiExactFinalPtsRange": [
     24,
     128
    ],
    "aiExactAmountRangeAtStake100": [
     2400,
     12800
    ]
   }
  },
  {
   "no": 11,
   "season": "s2",
   "variant": "tan",
   "id": "tan-11-bigwang-betrayal",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "비광의 배신 (비삼광 2점의 한)",
   "tanName": "제11탄 · 비광의 배신 (비삼광 2점의 한)",
   "tier": "비삼광(2점)+초단(3점)=5점에 묶어두고 3광이었으면 이겼을 텐데 약 올리는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-03",
    "m08-02",
    "m12-02",
    "m04-02",
    "m05-02",
    "m07-02",
    "m06-02",
    "m09-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m06-03",
    "m10-02",
    "m09-02",
    "m09-03",
    "m09-04",
    "m11-02",
    "m02-03",
    "m03-03"
   ],
   "handPlayer": [
    "m01-01",
    "m08-01",
    "m12-01",
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-03",
    "m07-01",
    "m07-03",
    "m08-03"
   ],
   "deck": [
    "m01-02",
    "m02-01",
    "m02-02",
    "m03-01",
    "m03-02",
    "m03-04",
    "m06-01",
    "m08-04",
    "m10-01",
    "m11-04",
    "m12-03",
    "m12-04",
    "m05-04",
    "m01-04",
    "m10-04",
    "m11-03",
    "m04-04",
    "m02-04",
    "m06-04",
    "m11-01",
    "m07-04",
    "m10-03"
   ],
   "drawOrder": [
    "m10-03",
    "m07-04",
    "m11-01",
    "m06-04",
    "m02-04",
    "m04-04",
    "m11-03",
    "m10-04",
    "m01-04",
    "m05-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m10-02"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-02",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 1광·8광·12비광으로 3광을 모으고 초단(4·5·7띠)까지 완성하지만, 하필 비광이 껴 있어 비삼광(2점)+초단(3점)=5점에서 멈춥니다. 비광 대신 3광이나 11광이었으면 6~7점 각이었는데 딱 1~2점 모자란 사이, 형님이 청단+국진폭탄+3연속 강탈로 4턴 역전승합니다.",
   "tauntLines": {
    "start": "어이쿠, 1광·8광에 비광까지 3광을 다 주네? 초단도 깔렸으니 쳐봐라.",
    "mid": "하필 비광이 껴서 비삼광 2점이네~ 3광이었으면 벌써 6점인데 아깝다!",
    "end": "비광이 발목 잡았구먼 아우야! 형님은 청단에 국진폭탄, 스톱이다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 143451,
    "uniqueStates": 11481,
    "aiWin": 143451,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 6,
    "playerPeakPi": 10,
    "aiBaseRange": [
     7,
     17
    ],
    "aiFinalPtsRange": [
     16,
     72
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 2388,
    "uniqueVisitedStates": 3561,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 5,
    "playerExactMaxPeakPi": 8,
    "aiMaxSteals": 3,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     7,
     10
    ],
    "aiExactFinalPtsRange": [
     14,
     40
    ],
    "aiExactAmountRangeAtStake100": [
     1400,
     4000
    ]
   }
  },
  {
   "no": 12,
   "season": "s2",
   "variant": "tan",
   "id": "tan-12-triple-double-tears",
   "first": "player",
   "turns": 4,
   "gukjin": "yeol",
   "title": "쌍피 부자의 눈물",
   "tanName": "제12탄 · 쌍피 부자의 눈물",
   "tier": "오동쌍피·비쌍피·국진쌍피 3개를 다 먹여주고 5점(12피)에서 묶는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m09-01",
    "m11-02",
    "m12-04",
    "m06-02",
    "m01-02",
    "m02-01",
    "m03-02",
    "m04-01"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m01-01",
    "m03-01",
    "m08-01",
    "m04-03",
    "m01-03",
    "m03-03",
    "m08-03"
   ],
   "handPlayer": [
    "m09-02",
    "m09-03",
    "m11-01",
    "m11-03",
    "m12-01",
    "m12-03",
    "m06-01",
    "m06-03",
    "m10-02",
    "m10-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-04",
    "m03-04",
    "m05-01",
    "m05-02",
    "m05-03",
    "m05-04",
    "m07-01",
    "m07-02",
    "m07-03",
    "m07-04",
    "m09-04",
    "m11-04",
    "m06-04",
    "m04-02",
    "m10-04",
    "m12-02",
    "m08-02",
    "m08-04",
    "m04-04",
    "m10-01"
   ],
   "drawOrder": [
    "m10-01",
    "m04-04",
    "m08-04",
    "m08-02",
    "m12-02",
    "m10-04",
    "m04-02",
    "m06-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m01-01"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m03-01"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m08-01",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 맞고의 꽃인 오동쌍피(11)·비쌍피(12)·국진쌍피(9) 3종 세트를 전부 독식하고 청단(6·9·10띠)까지 노리며 '피로만 10점 나겠다!' 하고 환호합니다. 하지만 단피 공급이 딱 끊기며 5점(최대 12피)에서 멈춰버리고, 그 사이 형님이 고도리+홍단+삼광+2월 폭탄으로 시원하게 엎어버립니다.",
   "tauntLines": {
    "start": "오동쌍피, 비쌍피, 국진까지 쌍피 세 개 다 아우 가져라~ 피 부자네!",
    "mid": "쌍피가 세 개인데 단피가 안 붙네? 5점에서 딱 멈췄구먼~",
    "end": "피만 모으다 판이 끝났네! 형님은 고도리·홍단·삼광 폭탄이다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 50996,
    "uniqueStates": 5196,
    "aiWin": 50996,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 5,
    "playerPeakPi": 12,
    "aiBaseRange": [
     9,
     14
    ],
    "aiFinalPtsRange": [
     20,
     120
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 2899,
    "uniqueVisitedStates": 4254,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 5,
    "playerExactMaxPeakPi": 12,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     11,
     11
    ],
    "aiExactFinalPtsRange": [
     22,
     44
    ],
    "aiExactAmountRangeAtStake100": [
     2200,
     4400
    ]
   }
  },
  {
   "no": 13,
   "season": "s2",
   "variant": "tan",
   "id": "tan-13-almost-every-dan",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "2/3 단의 저주 (5띠·고도리 6점)",
   "tanName": "제13탄 · 2/3 단의 저주 (5띠·고도리 6점)",
   "tier": "초단·청단 다 1장씩 모자란 5띠+고도리 6점에 묶어두는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m08-02",
    "m05-02",
    "m06-02",
    "m01-01",
    "m03-01",
    "m09-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-03",
    "m03-03",
    "m11-02",
    "m12-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m07-02"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m08-01",
    "m08-03",
    "m05-03",
    "m06-03",
    "m10-02",
    "m10-03"
   ],
   "deck": [
    "m01-02",
    "m01-04",
    "m03-02",
    "m04-04",
    "m05-01",
    "m02-04",
    "m08-04",
    "m10-01",
    "m11-03",
    "m11-04",
    "m12-02",
    "m12-03",
    "m07-01",
    "m06-01",
    "m12-01",
    "m06-04",
    "m11-01",
    "m05-04",
    "m03-04",
    "m07-04",
    "m07-03",
    "m10-04"
   ],
   "drawOrder": [
    "m10-04",
    "m07-03",
    "m07-04",
    "m03-04",
    "m05-04",
    "m11-01",
    "m06-04",
    "m12-01",
    "m06-01",
    "m07-01"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 고도리(5점)에 2홍·4초·5초·6청·10청까지 띠를 5장(1점)이나 모아 정확히 6점을 찍습니다. 초단(7초)이든 청단(9청)이든 딱 한 장만 나오면 바로 9점으로 끝나지만, 형님이 7초와 9청을 모두 틀어쥐고 4광+국진폭탄+3연속 강탈로 4턴에 마무리합니다.",
   "tauntLines": {
    "start": "고도리에 초단·청단까지 다 열려 보이네~ 아무거나 하나만 채워봐라!",
    "mid": "초단도 2장, 청단도 2장, 띠는 5장인데 단이 하나도 안 붙네? 6점 참 답답하지?",
    "end": "아우가 기다리던 9청은 형님 폭탄 안에 있었지~ 4광 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5040,
    "uniqueStates": 603,
    "aiWin": 5040,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 6,
    "playerPeakPi": 5,
    "aiBaseRange": [
     8,
     14
    ],
    "aiFinalPtsRange": [
     32,
     120
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 2087,
    "uniqueVisitedStates": 2951,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 6,
    "playerExactMaxPeakPi": 6,
    "aiMaxSteals": 3,
    "aiExactGoRange": [
     0,
     1
    ],
    "aiExactBaseRange": [
     9,
     12
    ],
    "aiExactFinalPtsRange": [
     18,
     104
    ],
    "aiExactAmountRangeAtStake100": [
     1800,
     10400
    ]
   }
  },
  {
   "no": 14,
   "season": "s2",
   "variant": "tan",
   "id": "tan-14-six-yeol-scream",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "6열끗의 절규 (멍따 1장 전)",
   "tanName": "제14탄 · 6열끗의 절규 (멍따 1장 전)",
   "tier": "열끗 6장+초단 5점까지 퍼주고 멍따(7열) 1장 앞에서 꺾는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m04-01",
    "m05-01",
    "m06-01",
    "m07-01",
    "m10-01",
    "m01-02",
    "m02-01",
    "m03-02"
   ],
   "handAi": [
    "m02-02",
    "m02-03",
    "m02-04",
    "m08-01",
    "m01-01",
    "m03-01",
    "m09-01",
    "m09-03",
    "m11-02",
    "m08-03"
   ],
   "handPlayer": [
    "m04-02",
    "m04-03",
    "m05-02",
    "m05-03",
    "m06-03",
    "m07-02",
    "m07-03",
    "m10-03",
    "m12-02",
    "m12-03"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-03",
    "m01-04",
    "m03-03",
    "m03-04",
    "m05-04",
    "m06-02",
    "m07-04",
    "m08-04",
    "m09-02",
    "m10-02",
    "m11-04",
    "m12-04",
    "m04-04",
    "m09-04",
    "m11-01",
    "m12-01",
    "m11-03",
    "m10-04",
    "m08-02",
    "m06-04"
   ],
   "drawOrder": [
    "m06-04",
    "m08-02",
    "m10-04",
    "m11-03",
    "m12-01",
    "m11-01",
    "m09-04",
    "m04-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "bomb",
     "month": 2,
     "ids": [
      "m02-02",
      "m02-03",
      "m02-04"
     ]
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m08-01"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m01-01"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m03-01",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "바닥에 열끗이 우수수 깔려 유저가 4·5·6·7·10·12열까지 열끗을 무려 6장이나 쓸어 담고 초단까지 얹어 5점을 기록합니다. 열끗 딱 1장만 더 먹으면 멍따(×2)가 터질 텐데, 남은 열끗(2·8·9)은 형님 손에 묶여 있고 형님이 4광+홍단+폭탄으로 깔끔하게 제압합니다.",
   "tauntLines": {
    "start": "바닥이 온통 동물(열끗) 농장이네~ 아우가 멍따 한번 노려봐라!",
    "mid": "우와 열끗이 벌써 6장이네! 딱 한 마리만 더 잡으면 멍따인데?",
    "end": "아이고, 마지막 한 마리는 형님 우리에 갇혀 있었네~ 4광·홍단 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5040,
    "uniqueStates": 647,
    "aiWin": 5040,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 5,
    "playerPeakPi": 5,
    "aiBaseRange": [
     7,
     12
    ],
    "aiFinalPtsRange": [
     14,
     48
    ],
    "aiGoRange": [
     0,
     0
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 2274,
    "uniqueVisitedStates": 3399,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 5,
    "playerExactMaxPeakPi": 6,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     7,
     7
    ],
    "aiExactFinalPtsRange": [
     14,
     28
    ],
    "aiExactAmountRangeAtStake100": [
     1400,
     2800
    ]
   }
  },
  {
   "no": 15,
   "season": "s2",
   "variant": "tan",
   "id": "tan-15-triple-jjok-magic",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "쪽·쪽·쪽! 3연속 쪽질",
   "tanName": "제15탄 · 쪽·쪽·쪽! 3연속 쪽질",
   "tier": "폭탄 하나 안 쓰고 2·3·4턴 연속 쪽(쪽!)으로 피 3장을 쏙 빼가는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m08-02",
    "m05-03",
    "m01-01",
    "m03-01",
    "m07-02",
    "m10-02"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m01-03",
    "m09-01",
    "m11-01",
    "m12-01",
    "m07-03",
    "m10-03",
    "m03-02",
    "m01-02"
   ],
   "handPlayer": [
    "m02-03",
    "m02-04",
    "m04-03",
    "m04-04",
    "m08-03",
    "m08-04",
    "m05-04",
    "m05-02",
    "m06-03",
    "m06-04"
   ],
   "deck": [
    "m06-01",
    "m03-03",
    "m05-01",
    "m07-01",
    "m08-01",
    "m09-02",
    "m09-03",
    "m10-01",
    "m11-03",
    "m11-04",
    "m12-02",
    "m12-03",
    "m12-04",
    "m01-04",
    "m11-02",
    "m04-02",
    "m09-04",
    "m02-02",
    "m03-04",
    "m10-04",
    "m07-04",
    "m06-02"
   ],
   "drawOrder": [
    "m06-02",
    "m07-04",
    "m10-04",
    "m03-04",
    "m02-02",
    "m09-04",
    "m04-02",
    "m11-02",
    "m01-04",
    "m12-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m09-01"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m11-01"
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m12-01",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "폭탄도 흔들기도 없이 순수 '뒤집기 손맛'으로만 유저를 농락하는 타짜의 정석 탄입니다. 유저가 고도리(5점)를 찍고 피를 모으는 사이, 형님이 2턴(9월 쪽)·3턴(11월 쪽)·4턴(12월 쪽) 3연속 쪽을 터뜨려 유저 피를 3장 연속 빼앗고 4광+피로 역전승합니다.",
   "tauntLines": {
    "start": "오늘은 폭탄 없이 조용히 손맛으로만 칠게. 고도리 편하게 먹어~",
    "mid": "어라? 9월 쪽! 또 11월 쪽! 형님 손끝이 오늘 자석인가 보네~",
    "end": "마지막 12월도 쪽! 3연속 쪽질에 피 다 털렸지? 4광 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5040,
    "uniqueStates": 538,
    "aiWin": 5040,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 5,
    "playerPeakPi": 4,
    "aiBaseRange": [
     8,
     13
    ],
    "aiFinalPtsRange": [
     32,
     56
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 514,
    "uniqueVisitedStates": 814,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 5,
    "playerExactMaxPeakPi": 4,
    "aiMaxSteals": 3,
    "aiExactGoRange": [
     0,
     1
    ],
    "aiExactBaseRange": [
     9,
     11
    ],
    "aiExactFinalPtsRange": [
     18,
     48
    ],
    "aiExactAmountRangeAtStake100": [
     1800,
     4800
    ]
   }
  },
  {
   "no": 16,
   "season": "s2",
   "variant": "tan",
   "id": "tan-16-four-gwang-tragedy",
   "first": "player",
   "turns": 4,
   "gukjin": "double",
   "title": "4광의 비극",
   "tanName": "제16탄 · 4광의 비극",
   "tier": "유저에게 4광(1·3·8·11광)을 통 크게 먹여주고 청단·초단으로 이기는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-03",
    "m03-03",
    "m08-02",
    "m04-02",
    "m05-02",
    "m06-02",
    "m07-02",
    "m10-02"
   ],
   "handAi": [
    "m04-03",
    "m06-03",
    "m10-03",
    "m09-01",
    "m09-03",
    "m09-04",
    "m12-01",
    "m04-01",
    "m05-01",
    "m07-01"
   ],
   "handPlayer": [
    "m01-01",
    "m01-04",
    "m03-01",
    "m03-04",
    "m08-01",
    "m08-03",
    "m11-01",
    "m11-04",
    "m02-01",
    "m02-03"
   ],
   "deck": [
    "m02-04",
    "bonus2",
    "m02-02",
    "m03-02",
    "m04-04",
    "m05-04",
    "m06-01",
    "m06-04",
    "m07-04",
    "m10-01",
    "m10-04",
    "m11-02",
    "m12-02",
    "m12-03",
    "m12-04",
    "m01-02",
    "m09-02",
    "m08-04",
    "m07-03",
    "bonus1",
    "m05-03",
    "m11-03"
   ],
   "drawOrder": [
    "m11-03",
    "m05-03",
    "bonus1",
    "m07-03",
    "m08-04",
    "m09-02",
    "m01-02",
    "m12-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m04-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m10-03"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 1광·3광·8광·11광까지 4광(4점)을 쓸어 담으며 '4광이면 무조건 이겼다! 비광만 오면 5광!' 하고 들뜹니다. 하지만 단이 하나도 안 붙고 피도 부족해 4점에서 묶인 사이, 형님이 비광을 숨긴 채 청단+초단+6띠+국진폭탄으로 4광을 눌러버리는 명승부 탄입니다.",
   "tauntLines": {
    "start": "광은 아우가 다 가져가라! 1·3·8·11광 4광까지 통 크게 양보한다~",
    "mid": "4광이면 멋있지~ 근데 나머지 3점은 어디서 채울 거야? 비광은 형님 품에 있는데!",
    "end": "4광 들고 지는 기분이 제일 짜릿하지? 청단·초단·6띠 폭탄 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5040,
    "uniqueStates": 460,
    "aiWin": 5040,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 4,
    "playerPeakPi": 9,
    "aiBaseRange": [
     7,
     12
    ],
    "aiFinalPtsRange": [
     14,
     48
    ],
    "aiGoRange": [
     0,
     0
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 1445,
    "uniqueVisitedStates": 2256,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 4,
    "playerExactMaxPeakPi": 10,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     8,
     9
    ],
    "aiExactFinalPtsRange": [
     16,
     36
    ],
    "aiExactAmountRangeAtStake100": [
     1600,
     3600
    ]
   }
  },
  {
   "no": 17,
   "season": "s2",
   "variant": "tan",
   "id": "tan-17-quiet-storm-comeback",
   "first": "ai",
   "turns": 4,
   "gukjin": "double",
   "title": "2턴 0점의 폭풍 반전",
   "tanName": "제17탄 · 2턴 0점의 폭풍 반전",
   "tier": "2턴까지 0점으로 잠잠하다 3~4턴에 고도리·청단·보너스로 몰아치는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-03",
    "m03-03",
    "m11-03",
    "m02-01",
    "m04-01",
    "m08-02",
    "m06-02",
    "m10-02"
   ],
   "handAi": [
    "m06-03",
    "m10-03",
    "bonus1",
    "bonus2",
    "m02-03",
    "m08-03",
    "m09-01",
    "m09-03",
    "m09-04",
    "m12-04"
   ],
   "handPlayer": [
    "m01-01",
    "m01-02",
    "m03-01",
    "m03-02",
    "m11-01",
    "m11-04",
    "m05-01",
    "m05-03",
    "m07-01",
    "m07-03"
   ],
   "deck": [
    "m02-02",
    "m03-04",
    "m04-02",
    "m05-02",
    "m06-01",
    "m06-04",
    "m07-02",
    "m08-01",
    "m08-04",
    "m10-01",
    "m10-04",
    "m11-02",
    "m12-03",
    "m12-02",
    "m01-04",
    "m09-02",
    "m04-04",
    "m12-01",
    "m07-04",
    "m04-03",
    "m05-04",
    "m02-04"
   ],
   "drawOrder": [
    "m02-04",
    "m05-04",
    "m04-03",
    "m07-04",
    "m12-01",
    "m04-04",
    "m09-02",
    "m01-04",
    "m12-02"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m10-03"
    },
    {
     "turn": 3,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m08-03"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ],
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "형님이 1·2턴 연속 0점으로 점수를 한 점도 못 내자, 유저가 1·3·11광(3광)을 먼저 챙기며 승기를 잡은 듯 착각합니다. 하지만 3턴에 고도리+쌍보너스, 4턴에 청단+국진폭탄이 한꺼번에 터지며 순식간에 판을 뒤집는 역전 탄입니다.",
   "tauntLines": {
    "start": "아우야, 1·3·11광 3광 먼저 챙겨가라. 형님은 좀 천천히 갈게.",
    "mid": "2턴까지 0점이라고 끝난 줄 알았지? 이제 고도리에 쌍보너스 나간다!",
    "end": "후반 몰아치기 맛 좀 봤지? 고도리·청단·국진폭탄 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 720,
    "uniqueStates": 92,
    "aiWin": 720,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 3,
    "playerPeakPi": 7,
    "aiBaseRange": [
     12,
     15
    ],
    "aiFinalPtsRange": [
     48,
     64
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 412,
    "uniqueVisitedStates": 588,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 3,
    "playerExactMaxPeakPi": 10,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     0
    ],
    "aiExactBaseRange": [
     11,
     13
    ],
    "aiExactFinalPtsRange": [
     22,
     52
    ],
    "aiExactAmountRangeAtStake100": [
     2200,
     5200
    ]
   }
  },
  {
   "no": 18,
   "season": "s2",
   "variant": "tan",
   "id": "tan-18-shake-then-bomb-5turn",
   "first": "ai",
   "turns": 5,
   "gukjin": "double",
   "title": "흔들고 폭탄까지 (5턴 심리전)",
   "tanName": "제18탄 · 흔들고 폭탄까지 (5턴 심리전)",
   "tier": "1턴 1월 흔들기 후 2턴까지 0점으로 끌어주다 4~5턴 폭탄으로 뒤집는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m02-01",
    "m04-01",
    "m08-02",
    "m03-01",
    "m09-02",
    "m11-01",
    "m12-01",
    "m07-02"
   ],
   "handAi": [
    "m01-01",
    "m01-03",
    "m01-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "bonus2",
    "m11-02",
    "m12-04",
    "bonus1"
   ],
   "handPlayer": [
    "m02-02",
    "m02-03",
    "m04-02",
    "m04-03",
    "m08-01",
    "m08-03",
    "m05-02",
    "m05-03",
    "m06-02",
    "m06-03"
   ],
   "deck": [
    "m04-04",
    "m03-02",
    "m05-01",
    "m06-01",
    "m07-01",
    "m07-04",
    "m08-04",
    "m10-01",
    "m10-02",
    "m11-03",
    "m11-04",
    "m10-04",
    "m01-02",
    "m12-02",
    "m03-03",
    "m10-03",
    "m02-04",
    "m12-03",
    "m06-04",
    "m03-04",
    "m05-04",
    "m07-03"
   ],
   "drawOrder": [
    "m07-03",
    "m05-04",
    "m03-04",
    "m06-04",
    "m12-03",
    "m02-04",
    "m10-03",
    "m03-03",
    "m12-02",
    "m01-02",
    "m10-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "shake",
     "id": "m01-01"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 4,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ]
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "형님이 1턴에 바닥에 없는 1월을 흔들고 2턴까지 0점으로 잠잠해 유저가 고도리(5점)를 먼저 찍으며 승리를 예감합니다. 하지만 3턴에 아까 흔든 1월을 회수하고, 4턴 쌍보너스+9월 국진폭탄(1고), 5턴 4광 마무리로 흔들기×폭탄×피박 콤보를 꽂아 넣습니다.",
   "tauntLines": {
    "start": "1월 세 장 들고 흔들고 시작한다! 근데 바닥에 없네... 아우 고도리 먼저 먹어~",
    "mid": "고도리 5점 좋네! 이제 아까 흔든 1월 챙기고, 쌍보너스+9월 국진폭탄 1고!",
    "end": "흔들기에 폭탄, 1고 4광까지! 5턴 풀코스 잘 구경했지 아우야?"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 5600,
    "uniqueStates": 573,
    "aiWin": 5600,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 5,
    "playerPeakPi": 8,
    "aiBaseRange": [
     10,
     14
    ],
    "aiFinalPtsRange": [
     88,
     240
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 2420,
    "uniqueVisitedStates": 3420,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 5,
    "playerExactMaxPeakPi": 9,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     1,
     1
    ],
    "aiExactBaseRange": [
     8,
     11
    ],
    "aiExactFinalPtsRange": [
     44,
     192
    ],
    "aiExactAmountRangeAtStake100": [
     4400,
     19200
    ]
   }
  },
  {
   "no": 19,
   "season": "s2",
   "variant": "tan",
   "id": "tan-19-six-point-seesaw-5turn",
   "first": "player",
   "turns": 5,
   "gukjin": "double",
   "title": "6점의 시소게임 (2턴 연속 헛스윙)",
   "tanName": "제19탄 · 6점의 시소게임 (2턴 연속 헛스윙)",
   "tier": "3턴 만에 3광+홍단 6점을 찍고 4·5턴 내내 딱 1점이 안 붙어 지는 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m01-02",
    "m02-02",
    "m03-02",
    "m08-02",
    "m06-02",
    "m09-02",
    "m10-02",
    "m11-01"
   ],
   "handAi": [
    "bonus1",
    "bonus2",
    "m06-03",
    "m10-03",
    "m11-02",
    "m12-04",
    "m09-01",
    "m09-03",
    "m09-04",
    "m07-02"
   ],
   "handPlayer": [
    "m01-01",
    "m01-03",
    "m02-01",
    "m02-03",
    "m03-01",
    "m03-03",
    "m08-01",
    "m08-03",
    "m05-01",
    "m05-04"
   ],
   "deck": [
    "m01-04",
    "m04-01",
    "m04-04",
    "m05-02",
    "m06-01",
    "m07-01",
    "m08-04",
    "m10-01",
    "m11-04",
    "m12-03",
    "m11-03",
    "m06-04",
    "m03-04",
    "m02-04",
    "m07-04",
    "m05-03",
    "m12-02",
    "m04-03",
    "m10-04",
    "m12-01",
    "m07-03",
    "m04-02"
   ],
   "drawOrder": [
    "m04-02",
    "m07-03",
    "m12-01",
    "m10-04",
    "m04-03",
    "m12-02",
    "m05-03",
    "m07-04",
    "m02-04",
    "m03-04",
    "m06-04",
    "m11-03"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "play_bonuses": [
      "bonus1",
      "bonus2"
     ],
     "type": "card",
     "id": "m06-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m11-02"
    },
    {
     "turn": 3,
     "type": "card",
     "id": "m12-04"
    },
    {
     "turn": 4,
     "type": "bomb",
     "month": 9,
     "ids": [
      "m09-01",
      "m09-03",
      "m09-04"
     ]
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m07-03",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "유저가 선공으로 3턴 만에 3광+홍단 6점에 도달해 '이제 아무거나 한 점만 나면 끝!'이라며 두 턴의 기회를 잡습니다. 하지만 4턴도 6점, 5턴도 6점에서 요지부동으로 묶인 사이 형님이 4턴 1고 → 5턴 청단+국진폭탄으로 뒤집는 숨 막히는 5턴 시소게임입니다.",
   "tauntLines": {
    "start": "3턴 만에 6점 찍을 패 줬으니까 4·5턴 안에 1점만 더 올려봐라~",
    "mid": "4턴도 6점, 5턴도 6점? 그 마지막 1점이 왜 이렇게 안 붙지?",
    "end": "두 턴이나 기회 줬는데 못 났네~ 청단에 국진폭탄, 1고 스톱!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 32928,
    "uniqueStates": 2714,
    "aiWin": 32928,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 6,
    "playerPeakPi": 10,
    "aiBaseRange": [
     9,
     15
    ],
    "aiFinalPtsRange": [
     20,
     128
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 3923,
    "uniqueVisitedStates": 6214,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 6,
    "playerExactMaxPeakPi": 9,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     1,
     1
    ],
    "aiExactBaseRange": [
     8,
     11
    ],
    "aiExactFinalPtsRange": [
     18,
     48
    ],
    "aiExactAmountRangeAtStake100": [
     1800,
     4800
    ]
   }
  },
  {
   "no": 20,
   "season": "s2",
   "variant": "tan",
   "id": "tan-20-s2-finale-5gwang-counter",
   "first": "player",
   "turns": 5,
   "gukjin": "double",
   "title": "시즌2 최종장 (4광 대치 끝 5광 피니시)",
   "tanName": "제20탄 · 시즌2 최종장 (4광 대치 끝 5광 피니시)",
   "tier": "5턴 접전에서 유저 초단+5띠 4점(8피)까지 올라간 뒤 마지막 턴 5광으로 끝내는 엔딩 탄",
   "lockScript": true,
   "goCall": "peak",
   "floor": [
    "m04-02",
    "m05-02",
    "m07-02",
    "m01-01",
    "m03-01",
    "m08-01",
    "m11-01",
    "m12-01"
   ],
   "handAi": [
    "m01-03",
    "m03-03",
    "m08-03",
    "m11-02",
    "m11-03",
    "m11-04",
    "m12-04",
    "m09-01",
    "m02-03",
    "m09-03"
   ],
   "handPlayer": [
    "m04-01",
    "m04-03",
    "m05-01",
    "m05-03",
    "m07-01",
    "m07-03",
    "m06-01",
    "m06-02",
    "m10-01",
    "m10-02"
   ],
   "deck": [
    "bonus1",
    "bonus2",
    "m01-02",
    "m01-04",
    "m02-01",
    "m03-02",
    "m06-04",
    "m08-02",
    "m08-04",
    "m10-04",
    "m12-02",
    "m12-03",
    "m07-04",
    "m09-02",
    "m10-03",
    "m05-04",
    "m09-04",
    "m04-04",
    "m02-02",
    "m02-04",
    "m03-04",
    "m06-03"
   ],
   "drawOrder": [
    "m06-03",
    "m03-04",
    "m02-04",
    "m02-02",
    "m04-04",
    "m09-04",
    "m05-04",
    "m10-03",
    "m09-02",
    "m07-04"
   ],
   "aiPlan": [
    {
     "turn": 1,
     "type": "card",
     "id": "m01-03"
    },
    {
     "turn": 2,
     "type": "card",
     "id": "m08-03"
    },
    {
     "turn": 3,
     "type": "bomb",
     "month": 11,
     "ids": [
      "m11-02",
      "m11-03",
      "m11-04"
     ]
    },
    {
     "turn": 4,
     "type": "card",
     "id": "m09-01"
    },
    {
     "turn": 5,
     "type": "card",
     "id": "m12-04",
     "is_final": true
    }
   ],
   "aiGoPolicy": "call_go_whenever_score_ge_7_and_gt_prevGo_and_remainingHand_ge_1_until_final_turn_then_stop",
   "narrative": "시즌2의 마지막을 장식하는 5턴 명승부입니다. 유저가 선공으로 4·5·7초단(3점)에 5띠(1점)와 8피까지 착실히 쌓아 4점으로 먼저 앞서나가며 4턴까지 형님과 팽팽하게 맞섭니다. 하지만 마지막 5턴, 형님이 숨겨둔 비광(12광)을 내리꽂으며 5광+피+폭탄(68~168점)으로 화려하게 피날레를 장식합니다.",
   "tauntLines": {
    "start": "시즌2 마지막 판이다 아우야. 초단에 띠·열끗까지 넉넉히 줄 테니 7점 먼저 찍어봐!",
    "mid": "4턴째 아우는 초단에 5띠 4점, 형님도 4광 4점 동점이네? 마지막 턴 승부다!",
    "end": "마지막 한 장이 비광이었다 아우야! 5광 피니시, 시즌2 완봉승이다!"
   },
   "engineProof": {
    "engine": "engine.js",
    "method": "scriptlocked_exhaustive_dfs",
    "leaves": 30240,
    "uniqueStates": 2048,
    "aiWin": 30240,
    "userWin": 0,
    "draw": 0,
    "playerPeakScore": 4,
    "playerPeakPi": 7,
    "aiBaseRange": [
     16,
     23
    ],
    "aiFinalPtsRange": [
     128,
     192
    ],
    "aiGoRange": [
     0,
     1
    ],
    "verdict": "필승"
   },
   "sourceProof": {
    "method": "exhaustive_state_space_dfs",
    "uniqueTerminalStates": 7745,
    "uniqueVisitedStates": 12338,
    "aiWinRateProven": 1,
    "playerExactMaxPeakScore": 4,
    "playerExactMaxPeakPi": 8,
    "aiMaxSteals": 1,
    "aiExactGoRange": [
     0,
     1
    ],
    "aiExactBaseRange": [
     17,
     20
    ],
    "aiExactFinalPtsRange": [
     68,
     168
    ],
    "aiExactAmountRangeAtStake100": [
     6800,
     16800
    ]
   }
  }
 ]
};  /* 1~4단계를 골고루 섞은 대표 레퍼토리 5종(5연승 복수 난입에서 순환 출격) */
  var REPERTOIRE = [1, 4, 5, 8, 10];

  function pool(first) { return first === 'ai' ? DATA.aiFirst : DATA.playerFirst; }
  function byStage(first, stage) {
    var list = pool(first);
    for (var i = 0; i < list.length; i++) if (list[i].stage === stage) return list[i];
    return list[0] || null;
  }
  /* 5연승 난입 — 현재 선공에 맞는 풀에서 레퍼토리를 순환 출격시킨다 */
  function pickTazzaPreset(tazzaData, first, tierIndex) {
    var data = tazzaData || DATA;
    var rep = data.REPERTOIRE || REPERTOIRE;
    var n = rep.length;
    var i = ((Math.floor(tierIndex) || 0) % n + n) % n;
    var stage = rep[i];
    var list = (first === 'ai') ? data.aiFirst : data.playerFirst;
    for (var k = 0; k < list.length; k++) if (list[k].stage === stage) return list[k];
    return list[0] || null;
  }
  function extremeBoss(first) {
    for (var i = 0; i < DATA.extreme.length; i++) if (DATA.extreme[i].first === first) return DATA.extreme[i];
    return DATA.extreme[0];
  }
  function all() { return DATA.aiFirst.concat(DATA.playerFirst); }
  function every() { return all().concat(DATA.extreme, [DATA.bait], DATA.tans || []); }
  /* 필승 탄 — 타짜의 10대 필승 탄(시즌1·2) 20종. 선공별 목록 */
  function tansOf(first) {
    var list = DATA.tans || [];
    var key = (first === 'ai') ? 'ai' : 'player';
    return list.filter(function (p) { return p.first === key; });
  }
  /* 엔진 전수 DFS 실측에서 유저 승 0 · 무 0으로 나온 탄 */
  function tansProven() {
    return (DATA.tans || []).filter(function (p) {
      var e = p.engineProof || {};
      return e.userWin === 0 && e.draw === 0;
    });
  }
  /* 대국하기 — 20종 + 극한 보스 2종 + 5광 미끼 + 20탄(쇼케이스 제외) 중 하나를 무작위로 */
  function randomPreset(rand) {
    var list = every();
    var r = typeof rand === 'function' ? rand() : Math.random();
    var i = Math.floor(r * list.length) % list.length;
    return list[i];
  }
  function stages() { return DATA.aiFirst.slice().sort(function (a, b) { return a.stage - b.stage; }); }

  var API = {
    schema: 'pickle-matgo-tazza-presets/5',
    aiFirst: DATA.aiFirst, playerFirst: DATA.playerFirst, extreme: DATA.extreme,
    bait: DATA.bait, showcase: DATA.showcase, tans: DATA.tans || [],
    REPERTOIRE: REPERTOIRE,
    pool: pool, byStage: byStage, extremeBoss: extremeBoss, all: all, every: every, stages: stages,
    tansOf: tansOf, tansProven: tansProven,
    randomPreset: randomPreset,
    pickTazzaPreset: pickTazzaPreset
  };
  root.TAZZA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
