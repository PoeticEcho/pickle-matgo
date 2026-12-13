/* =====================================================================
   피클 맞고 — 전설의 타짜 형님 20종 + 극한 보스 2종 + 5광 미끼 + 868,352점 쇼케이스
     · 타짜 선공 10종(aiFirst) + 유저 선공 10종(playerFirst) = 20종
     · extreme: 초장기 난공불락 보스 2종(7고·6고) — v2 전수 상태공간 DP 증명(24,241 / 20,051 상태)
     · bait: 5광 미끼 · 고박 대역전 — 유저가 7점에서 스톱하면 승리, 1고를 누르면 고박 파산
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
  "summary": "유저가 3턴(4광+홍단 7점)에 탐욕을 참고 스톱하면 유저 승리(7~14점). 실제 사람처럼 눈앞의 5광 미끼(손패 12비광 + 바닥 12비열, 상대 0점·피0장)를 보고 '1고'를 누르는 순간, 이후 전 분기(66)에서 100% 타짜 고박 파산(폭탄·피박·독박 ×8 = 88~136점).",
  "disclaimer": "유저가 3턴(4광+홍단 7점)에 탐욕을 참고 스톱하면 유저 승리(7~14점). 실제 사람처럼 눈앞의 5광 미끼(손패 12비광 + 바닥 12비열, 상대 0점·피0장)를 보고 '1고'를 누르는 순간, 이후 전 분기(66)에서 100% 타짜 고박 파산(폭탄·피박·독박 ×8 = 88~136점).",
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
    "ids": [
     "m06-01",
     "m06-03",
     "m06-04"
    ],
    "call_go": true
   },
   {
    "turn": 5,
    "type": "card",
    "id": "m05-03",
    "call_go": true
   },
   {
    "turn": 6,
    "type": "card",
    "id": "m07-03",
    "call_go": true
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
   "verifiedBranches": 66,
   "aiWinRateAfterPlayer1Go": 1,
   "playerMaxScoreAfter1Go": 7,
   "aiExactFinalPts": 88,
   "aiFinalPtsRange": [
    88,
    136
   ],
   "aiExactAmountAtStake100": 8800,
   "guaranteedMults": [
    "폭탄(×2)",
    "피박(×2)",
    "독박(×2)"
   ],
   "totalMultiplier": 8,
   "remeasured": "2026-12-13 tests/bait_branches.js — 화면(bait_actual.py)이 저장한 미끼 국면 상태에서 전수 분기, 공정 대전 엔진(853a00e+) 기준",
   "previousClaim": "480분기 · 736점(32배) — 덱을 읽던 타짜 판단으로 잰 값"
  }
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
 }
};

  /* 1~4단계를 골고루 섞은 대표 레퍼토리 5종(5연승 복수 난입에서 순환 출격) */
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
  function every() { return all().concat(DATA.extreme, [DATA.bait]); }
  /* 대국하기 — 22종 + 5광 미끼(쇼케이스 제외) 중 하나를 무작위로 */
  function randomPreset(rand) {
    var list = every();
    var r = typeof rand === 'function' ? rand() : Math.random();
    var i = Math.floor(r * list.length) % list.length;
    return list[i];
  }
  function stages() { return DATA.aiFirst.slice().sort(function (a, b) { return a.stage - b.stage; }); }

  var API = {
    schema: 'pickle-matgo-tazza-presets/4',
    aiFirst: DATA.aiFirst, playerFirst: DATA.playerFirst, extreme: DATA.extreme,
    bait: DATA.bait, showcase: DATA.showcase,
    REPERTOIRE: REPERTOIRE,
    pool: pool, byStage: byStage, extremeBoss: extremeBoss, all: all, every: every, stages: stages,
    randomPreset: randomPreset,
    pickTazzaPreset: pickTazzaPreset
  };
  root.TAZZA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
