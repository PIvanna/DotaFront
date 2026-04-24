# CURSOR PROMPT — DOTA 2 ANALYTICS: PREDICTIONS / ORACLE PAGE REFACTOR

> **This repo:** implementation lives in `app/(user)/predictions/page.tsx` (not `src/pages/…`).  
> **Done (2026):** Oracle UI, `OracleTeamField`, `OracleH2HBlock`, SignalR progress, `parseMlPredictSyncEvent` in `lib/api-service.ts`.

---

## КОНТЕКСТ ПРОЄКТУ

Ти працюєш над **DotaAnalytics** — темним esports-дашбордом.  
Стек: **React + TypeScript + Tailwind CSS + Recharts + Lucide React + Framer Motion**.  
SignalR: `@microsoft/signalr` — для real-time оновлень прогнозу.

---

## ДИЗАЙН-СИСТЕМА

- Фони: `#0f172a`, `#1e293b`, `#334155`, `#020617`
- Cyan `#00d4ff`, Gold `#fbbf24`, Emerald `#10b981`, Rose `#ef4444`, Purple `#a855f7` (Oracle), Orange `#f97316`
- Картки: `bg-slate-800/50 border border-slate-700 rounded-xl backdrop-blur-sm`
- Oracle hover: `hover:border-[#a855f7]/30 hover:shadow-[0_0_20px_rgba(168,85,247,0.1)]`

---

## API (приклад)

- `POST /api/prediction/predict` — `team1ExternalId`, `team2ExternalId` → 202, результат у SignalR
- `GET /api/prediction/compare-teams?...`
- У цьому фронті: `getTeamLookup`, `predictWinner`, `getTeamsComparison` з `lib/api-service.ts`

---

## SIGNALR

- Хаб: `NEXT_PUBLIC_SIGNALR_HUB_URL` або `http://localhost:5082/syncHub`
- Подія: `ReceiveSyncUpdate` → `syncType === 'MLPredict'`
- `accessTokenFactory` → `localStorage.getItem('auth_token')`
- Допоміжні функції: `parseMlPredictSyncEvent`, `isMlPredictFailureStatus`, `parsePredictionResultPayload`

---

## CHECKLIST (реалізовано)

- [x] Підключення / cleanup, Bearer для хаба
- [x] MLPredict: progress + status + result
- [x] POST з `team1ExternalId` / `team2ExternalId`
- [x] Loading: кристал + progress bar
- [x] Ready: кольори %, probability bar, favored, model
- [x] Error + retry, admin link для no active model
- [x] H2H + compare teams
- [x] Team search + clear
- [x] Банер Oracle (purple), локальна історія прогнозів

*Версія doc: 1.1 | 2026*
