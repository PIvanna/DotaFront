# Oracle: результати + H2H — що зроблено у фронті

## Парсинг `result` (MLPredict)

- `parsePredictionResultPayload` тепер читає:
  - **`h2hHistory`** (раніше не враховувалось) і пріоритет у списку полів
  - **`modelUsed`** на корені об’єкта
  - шанси з **`team1` / `team2`: `winChance` / `WinChance`**, якщо немає top-level `team1WinChance` тощо
- `parseOracleTeamFromPredictPayload`: **`externalId` / `ExternalId`** з вкладених `team*`

## SignalR

- Якщо parse падає — **явна помилка** в UI, а не тиха відсутність картки
- Якщо `progress === 0` і немає `result` — показ `status` як помилка (після очищення `❌`)

## H2H

- `h2hHistory` → внутрішній `h2h` / `parseH2HHistoryOpenDotaRows` (snake_case)
- Порожній список — **окремий** блок “No previous matches…”, а не нічого

## Compare teams

- Якщо `?t1Id=&t2Id=` не вдався, повтор з **`?t1ExtId=&t2ExtId=`**

## Історія (sessionStorage)

- Ключ **`oracleHistory`**, max **10**; читання також зі старого ключа `dota-ml-prediction-history-v1`
- У запис: `confidence = Math.max(team1%, team2%)` у 0–100, час з `predictedAt` за наявності

*Див. `lib/api-service.ts` — `parsePredictionResultPayload`, `getTeamsComparison`; `app/(user)/predictions/page.tsx` — handler і UI.*
