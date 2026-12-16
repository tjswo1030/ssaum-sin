# 무료 AI 서버 (Cloudflare Worker)

사이트가 보낸 게임 정보(주제, 분위기, 선수 정보)로 이 서버가 직접 프롬프트를 만들어 Gemini에 보냅니다.
Gemini 키는 서버에만 있고, 사이트 코드에는 들어가지 않습니다.

- `POST /generate` : `{ type: 'fighters', config, players }` 또는 `{ type: 'battle', config, fighters, round }` → `{ text }`
- `GET /health` : 키가 등록됐는지 확인
- 기본 모델은 `gemini-flash-lite-latest`이고, 바쁘거나 사용량이 차면 `gemini-flash-latest`로 한 번 더 시도합니다.
- 같은 IP에서 1분에 8번까지만 받습니다. (`wrangler.toml`의 `[[ratelimits]]`)
- 요청은 `ALLOWED_ORIGINS`에 있는 사이트에서 온 것만 받습니다.

## 배포

`main`에 `worker/`나 `src/lib/prompts.js`가 바뀌어 올라가면 GitHub Actions(`.github/workflows/worker.yml`)가 자동으로 배포합니다.
저장소 Settings → Secrets and variables → Actions에 아래 세 값이 있어야 합니다.

- `CLOUDFLARE_API_TOKEN` : Cloudflare의 "Edit Cloudflare Workers" 템플릿으로 만든 API 토큰
- `CLOUDFLARE_ACCOUNT_ID` : Cloudflare 계정 ID
- `GEMINI_API_KEY` : Google AI Studio에서 받은 키 (결제 등록 안 한 무료 프로젝트)

배포가 끝나면 Actions 실행 기록의 요약에 서버 주소(`https://ssaum-sin-ai.….workers.dev`)가 나옵니다.
그 주소를 `src/config.js`의 `AI_PROXY_URL`에 넣으면 사이트가 무료 AI를 씁니다.
