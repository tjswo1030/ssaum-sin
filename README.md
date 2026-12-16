# 싸움의 신 · AI 말싸움 배틀 아레나

**바로 하기: https://tjswo1030.github.io/ssaum-sin/**

친구들끼리 의견이 갈렸을 때, AI가 대신 말싸움을 붙여서 승자와 패자를 가려 주는 웹 앱이에요.
분위기는 아케이드 격투 게임과 법정 게임을 섞은 느낌이고, 휴대폰에서 바로 하기 좋게 만들었어요.

## 실행하기

```bash
npm install
npm run dev
```

브라우저에서 터미널에 나온 주소(보통 http://localhost:5173)를 열면 돼요.
`main` 브랜치에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 자동으로 빌드해서 GitHub Pages에 올려요.

## 게임 흐름

1. **로비**: 인원(2~4명), 토론 주제, 배틀 분위기(법정 공방 / 팩폭 난무 / 막장 토론) 선택
2. **선수 등록**: 이름, 핵심 주장, 배경과 TMI 입력 ("예시로 채우기"로 바로 테스트 가능)
3. **VS 화면**: AI가 만든 칭호, 성격, 말투, 입버릇, 스탯 4종, SVG 아바타 + FIGHT 버튼
4. **배틀**: 턴제 말싸움, 멘탈 게이지, 타이핑 말풍선, "치명타!", "팩트 폭격!", "이의 있음!" 이펙트, 화면 흔들림, 효과음, 자동 재생(1x/2x), 클릭/스페이스로 넘기기
5. **판결**: 승자 트로피, 패자 도장, 판결 이유, 오늘의 명대사, 벌칙 추천(다시 뽑기), 다시 붙기, 결과 텍스트 복사, 판결문 이미지 저장/공유

## AI 모드

화면 오른쪽 위 설정에서 고를 수 있어요.

| 모드 | 설명 |
|---|---|
| 무료 AI | 기본값. 키 없이 이 사이트의 무료 AI 서버(`worker/`, Gemini 무료 등급)를 써요. 사용량이 다 차거나 서버가 응답하지 않으면 알림을 띄우고 데모 모드로 이어서 진행해요 |
| 데모 모드 | 키 없이 바로 동작. 입력한 이름, 주장, TMI 키워드(군대, 안경, 회사, 학교, 운동, 게임, 술 등)를 반영해 캐릭터와 대사를 만들어요 |
| Claude (내장) | Claude 아티팩트에서 열었을 때만 보여요. 키 없이 Claude가 생성해요 |
| Claude API | 내 Anthropic API 키 사용. 기본 모델 `claude-opus-5-5`, 공식 SDK(`@anthropic-ai/sdk`) 사용 |
| OpenAI | 내 OpenAI 키 사용. 기본 모델 `gpt-5-mini` (설정에서 변경 가능) |
| Gemini | 내 Google AI Studio 키 사용. 기본 모델 `gemini-flash-lite-latest` (설정에서 변경 가능) |

- AI 응답은 그대로 쓰지 않고 `src/lib/normalize.js`에서 값 범위를 맞추고, 빠진 부분은 데모 모드 결과로 채워요.
- 판결과 멘탈 게이지가 어긋나지 않게, 패자는 마지막 일격에 정확히 0이 되고 승자가 가장 많이 남도록 피해량을 다듬어요.
- AI 호출이 실패하면 "다시 시도" 또는 "데모 모드로 진행"을 고를 수 있어요.

### API 키 보안 주의

설정에 직접 넣는 키는 서버를 거치지 않고 브라우저에서 AI 회사로 바로 보내져요. 그래서 자기 키는 자기 브라우저에서만 쓰세요.
**사이트 코드에는 어떤 키도 넣지 마세요.** 모두가 함께 쓰는 무료 AI는 키를 Cloudflare 서버(`worker/`)에만 두고,
서버가 정해진 게임 프롬프트만 만들어 보내도록 되어 있어요. 자세한 내용은 `worker/README.md`를 보세요.

무료 등급 Gemini에 보낸 내용은 Google이 서비스 개선에 쓸 수 있어요. 실명이나 민감한 개인정보는 넣지 않는 게 좋아요.

## 파일 구조

```
src/
  App.jsx                 단계 전환과 전체 상태
  components/
    Lobby.jsx             1단계: 인원, 주제, 분위기
    PlayerSetup.jsx       2단계: 선수 정보 입력
    Generating.jsx        로딩 화면, 오류 카드
    Versus.jsx            3단계: 대진표와 FIGHT 버튼
    Battle.jsx            4단계: 턴제 배틀 연출
    Result.jsx            5단계: 판결, 공유
    Avatar.jsx, HpBar.jsx, StatBars.jsx, Header.jsx, SettingsModal.jsx, ui.jsx
  lib/
    ai.js                 AI 호출 (내 키, 무료 AI 서버)
    prompts.js            프롬프트와 입력값 정리 (무료 AI 서버도 같이 씀)
    engine.js             설정에 맞는 AI 고르기, 생성 흐름
    mock.js               데모 모드 (키워드 감지, 대사 템플릿)
    normalize.js          AI 응답 검증, 게이지 밸런스
    avatar.js             외형 정보로 SVG 캐릭터 그리기
    sound.js              Web Audio 효과음
    share.js              결과 텍스트, 판결문 이미지
    text.js               한국어 조사 처리, 시드 고정 난수
  config.js               무료 AI 서버 주소
worker/                   무료 AI 서버 (Cloudflare Worker)
```
