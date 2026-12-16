// 무료 AI 서버(Cloudflare Worker) 주소. 빈 문자열로 바꾸면 무료 AI 모드는 꺼지고 데모 모드로 동작해요.
// 빌드할 때 VITE_AI_PROXY_URL 환경 변수로 바꿀 수도 있어요.
export const AI_PROXY_URL = import.meta.env?.VITE_AI_PROXY_URL || 'https://ssaum-sin-ai.ssaumsin.workers.dev';
