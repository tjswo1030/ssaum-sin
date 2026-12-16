// 데모 모드(Mock AI): API 키 없이도 입력한 이름, 주제, TMI를 반영해 캐릭터와 배틀 대본을 만들어요.
import { makeRng, fill, clip, hashString } from './text.js';
import { normalizeLook } from './avatar.js';

const TRAITS = [
  {
    id: 'military', nick: '군인', re: /군대|군필|해병|육군|공군|해군|전역|병장|예비군|부대|입대|군생활/,
    titles: ['각 잡힌 말년병장', '전역해도 군기반장', '논리 해병대'],
    personality: '원칙과 규칙에 목숨 거는 각 잡힌 원칙주의자',
    speech: '다나까 말투로 짧고 단호하게 끊어 말함',
    catchphrase: '이건 기본 중의 기본입니다!',
    stat: { mental: 20, logic: 5 },
    look: { hat: 'military', hair: 'buzz', brows: 'angry', outfit: 'uniform', outfitColor: '#4b5d3a' },
    self: '군대에서 다져진 정신력으로', jab: '전역한 지가 언젠데 아직도 우기기만 하면서',
  },
  {
    id: 'glasses', nick: '분석가', re: /안경|렌즈|시력/,
    titles: ['안경 고쳐 쓰는 논리왕', '팩트 체크 안경잡이'],
    personality: '말하기 전에 안경부터 고쳐 쓰는 냉철한 분석가',
    speech: '"자, 정리해 보면"으로 시작하는 차분한 설명 말투',
    catchphrase: '자, 팩트만 정리해 보죠.',
    stat: { logic: 20 },
    look: { glasses: 'square', eyes: 'sharp' },
    self: '안경을 고쳐 쓰고 냉정하게 분석해 보면', jab: '안경 닦고 다시 보면 알 텐데',
  },
  {
    id: 'frugal', nick: '짠돌이', re: /짠돌|짠순|절약|가성비|더치|n빵|엔빵|정산|술값|계산|아끼|돈/i,
    titles: ['가성비에 미친 짠돌이', '1원 단위 정산왕', '영수증 수집가'],
    personality: '영수증을 인생의 증거물로 여기는 계산 장인',
    speech: '금액과 숫자부터 들이미는 정산 말투',
    catchphrase: '영수증은 거짓말을 안 해.',
    stat: { logic: 12, shameless: 10 },
    look: { eyes: 'sharp', mouth: 'smirk' },
    self: '1원 단위까지 계산해 본 결과', jab: '돈 얘기만 나오면 갑자기 계산기부터 꺼내면서',
  },
  {
    id: 'office', nick: '직장인', re: /회사|직장|야근|팀장|대리|과장|사원|출근|퇴근|월급|상사|보고서/,
    titles: ['야근에 찌든 보고서 장인', '퇴근만 기다리는 프로 직장인'],
    personality: '모든 걸 보고서처럼 정리하려는 프로 직장인',
    speech: '"결론부터 말씀드리면"을 입에 달고 사는 회의 말투',
    catchphrase: '결론부터 말씀드리면, 제가 맞습니다.',
    stat: { logic: 10, mental: 6 },
    look: { outfit: 'suit', eyes: 'sleepy' },
    self: '보고서 100장 써 본 짬으로', jab: '회사에서 보고서 쓰듯이 말 돌리면서',
  },
  {
    id: 'student', nick: '벼락치기', re: /학교|대학|학번|과제|시험|학생|고딩|대딩|수업|학점|휴학|복학|새내기|조별/,
    titles: ['과제 미루기 장인', '벼락치기 토론 천재'],
    personality: '마감 1분 전에 초인적인 힘을 내는 벼락치기형',
    speech: '밈과 줄임말이 섞인 MZ 말투',
    catchphrase: '이거 완전 레전드 아님?',
    stat: { shameless: 15 },
    look: { hat: 'graduation', outfit: 'hoodie' },
    self: '학점은 몰라도 논리만큼은 A+인 내가', jab: '과제도 마감 1분 전에 내는 사람이',
  },
  {
    id: 'gym', nick: '헬창', re: /헬스|운동|근육|3대|벌크|러닝|크로스핏|축구|농구|피티|PT/i,
    titles: ['3대 500 근육 논객', '단백질로 토론하는 헬창'],
    personality: '모든 문제를 근성과 정신력으로 해결하려는 근육맨',
    speech: '"그냥 하면 돼"가 입버릇인 단순 명쾌 말투',
    catchphrase: '논리도 근육이다. 쓰면 커진다.',
    stat: { mental: 15, shameless: 6 },
    look: { outfit: 'tank', hat: 'headband', brows: 'angry' },
    self: '3대 500 치는 마음가짐으로', jab: '근육으로 토론하는 것도 아니면서',
  },
  {
    id: 'gamer', nick: '게이머', re: /게임|롤|배그|발로|랭크|겜|피시방|PC방|스팀|닌텐도|티어/i,
    titles: ['랭크전 탈주 닌자', '훈수 두는 다이아 유저'],
    personality: '모든 상황을 게임 용어로 해석하는 프로게이머 지망생',
    speech: '"이거 완전 트롤이네"처럼 게임 용어를 섞어 쓰는 말투',
    catchphrase: '이 판은 내가 캐리한다.',
    stat: { factbomb: 10, shameless: 10 },
    look: { outfit: 'hoodie', eyes: 'sharp', hat: 'beanie' },
    self: '랭크전에서 단련된 피지컬로', jab: '게임에서도 질 것 같으면 탈주하면서',
  },
  {
    id: 'drinker', nick: '술꾼', re: /술|소주|맥주|막걸리|와인|주량|해장|회식|만취/,
    titles: ['소주 세 병의 기억술사', '해장국 앞의 철학자'],
    personality: '술자리 기억만큼은 블랙박스급인 목격자',
    speech: '"내가 그날 다 봤어"로 시작하는 목격자 말투',
    catchphrase: '그날 밤의 진실은 내가 안다.',
    stat: { shameless: 14, mental: 6 },
    look: { accessory: 'blush' },
    self: '그날 술자리를 전부 기억하는 내가', jab: '술 마시면 기억도 못 하는 사람이',
  },
  {
    id: 'late', nick: '지각쟁이', re: /지각|늦게|늦는|약속 ?시간/,
    titles: ['상습 지각 변명왕'],
    personality: '변명 하나는 노벨상감인 상습 지각러',
    speech: '"아니 그게 아니라"로 시작하는 해명 말투',
    catchphrase: '아니 그게 아니라, 들어 봐.',
    stat: { shameless: 20, logic: -6 },
    look: { accessory: 'sweat' },
    self: '변명이라면 누구보다 자신 있는 내가', jab: '약속 시간도 못 지키는 사람이',
  },
  {
    id: 'foodie', nick: '먹보', re: /맛집|배고|야식|치킨|라면|디저트|요리|먹방|먹는/,
    titles: ['맛집 리스트 보유자', '야식 앞의 협상가'],
    personality: '먹는 문제라면 절대 양보하지 않는 미식가',
    speech: '음식 비유를 섞어 맛깔나게 말하는 말투',
    catchphrase: '이 논쟁, 내가 맛있게 끝내 줄게.',
    stat: { mental: 10 },
    look: { accessory: 'blush', mouth: 'grin' },
    self: '맛집 300곳을 검증한 미각으로', jab: '먹을 거 앞에서는 논리가 사라지면서',
  },
  {
    id: 'elder', nick: '큰형님', re: /형이|누나|언니|오빠|선배|맏|장남|장녀|나이 ?많|빠른년생/,
    titles: ['나이로 밀어붙이는 큰형님', '인생 2회차 선배님'],
    personality: '"내가 살아 봐서 아는데"가 필살기인 인생 선배',
    speech: '훈계조가 살짝 섞인 선배 말투',
    catchphrase: '내가 살아 봐서 아는데 말이야.',
    stat: { shameless: 10, mental: 10 },
    look: { accessory: 'mustache' },
    self: '인생 선배로서 말하는데', jab: '나이로 이기려고 하면서',
  },
  {
    id: 'lazy', nick: '귀차니스트', re: /귀찮|게으|늦잠|집순|집돌|누워|침대/,
    titles: ['누워서 토론하는 귀차니스트'],
    personality: '에너지는 아끼지만 말싸움엔 진심인 귀차니스트',
    speech: '느릿느릿하지만 한 방이 있는 말투',
    catchphrase: '길게 말하기 귀찮으니까 한 줄로 끝낸다.',
    stat: { factbomb: 15, mental: -5 },
    look: { eyes: 'sleepy', outfit: 'hoodie' },
    self: '누워서도 이길 수 있는 내가', jab: '움직이기 싫어서 대충 말하는 사람이',
  },
];

const DEFAULT_BY_STAT = {
  logic: { titles: ['논리 폭주 기관차', '반박 자판기'], personality: '근거 없이는 한 마디도 안 하는 논리 덕후', speech: '"근거는요?"를 입에 달고 사는 말투', catchphrase: '근거 가져와, 그럼 인정할게.' },
  shameless: { titles: ['뻔뻔함 만렙 토론러', '철판 깐 우기기 장인'], personality: '틀려도 당당한 강철 얼굴의 소유자', speech: '절대 사과하지 않는 당당한 말투', catchphrase: '내가 틀렸다는 증거 있어?' },
  factbomb: { titles: ['뼈 때리는 팩폭러', '말 한마디 천 냥 빚쟁이'], personality: '한마디로 분위기를 얼려 버리는 팩트 저격수', speech: '짧고 차갑게 핵심만 찌르는 말투', catchphrase: '팩트만 말할게. 아파도 참아.' },
  mental: { titles: ['강철 멘탈 수비수', '무슨 말을 들어도 평온한 자'], personality: '어떤 공격에도 흔들리지 않는 평정심의 화신', speech: '차분하고 여유로운 말투', catchphrase: '응, 그래서? 난 괜찮은데.' },
};

const GENERIC_JAB = ['근거 하나 없이 목소리만 크면서', '아까부터 말만 길게 하면서', '불리하면 화제부터 돌리면서'];
const GENERIC_SELF = ['내 양심을 걸고', '친구로서 진심으로', '상식적으로 생각해 보면'];

export function detectTraits(text) {
  return TRAITS.filter((t) => t.re.test(text));
}

function topStat(stats) {
  return Object.entries(stats).sort((a, b) => b[1] - a[1])[0][0];
}

function clampStat(v) {
  return Math.max(1, Math.min(100, Math.round(v)));
}

export function mockFighters({ players, config, round = 1 }) {
  const usedTitles = new Set();
  return players.map((p, i) => {
    const text = `${p.name} ${p.claim} ${p.bio}`;
    const rng = makeRng(`${text}|${config.topic}|${i}`);
    const traits = detectTraits(text);
    const stats = {
      logic: rng.int(35, 82),
      shameless: rng.int(30, 85),
      factbomb: rng.int(30, 85),
      mental: rng.int(30, 85),
    };
    if (p.claim.length > 40) stats.logic += 8;
    if (/[!?]{2,}|ㅋㅋ|ㅎㅎ/.test(p.claim)) stats.shameless += 10;
    for (const t of traits) for (const [k, v] of Object.entries(t.stat)) stats[k] += v;
    for (const k of Object.keys(stats)) stats[k] = clampStat(stats[k]);

    const main = traits[0];
    const fallback = DEFAULT_BY_STAT[topStat(stats)];
    let title = rng.pick((main || fallback).titles);
    if (usedTitles.has(title)) title = rng.pick(DEFAULT_BY_STAT[topStat(stats)].titles);
    if (usedTitles.has(title)) title = `${title} 2호`;
    usedTitles.add(title);

    let lookRaw = {};
    for (const t of traits.slice().reverse()) lookRaw = { ...lookRaw, ...t.look };
    if (/안경/.test(text)) lookRaw.glasses = rng.pick(['round', 'square']);
    if (/선글/.test(text)) lookRaw.glasses = 'sunglasses';
    if (/장발|긴 ?머리|머리 ?길/.test(text)) lookRaw.hair = 'long';
    if (/대머리|민머리|탈모/.test(text)) lookRaw.hair = 'bald';
    if (/곱슬|파마|펌/.test(text)) lookRaw.hair = 'curly';
    if (/수염/.test(text)) lookRaw.accessory = 'mustache';
    const look = normalizeLook(lookRaw, rng);

    const personality = main ? main.personality : fallback.personality;
    const second = traits[1];
    return {
      title,
      personality: second ? `${personality}, 알고 보면 ${second.nick} 기질도 있음` : personality,
      speech: (main || fallback).speech,
      catchphrase: (main || fallback).catchphrase,
      stats,
      look,
      traits: traits.map((t) => t.id),
      _seed: hashString(text) + round,
    };
  });
}

// ---------------- 배틀 대본 ----------------

const LINES = {
  court: {
    normal: [
      '존경하는 재판장님, 저 {me}, 분명히 말씀드립니다. {myClaim}. 이건 상식의 문제입니다.',
      '본 사건의 쟁점은 단 하나, "{topic}". 그리고 정답은 제 쪽에 있습니다.',
      '{self} 진술하겠습니다. {myClaim}. 이상입니다.',
      '재판장님, 증거는 차고 넘칩니다. {myClaim}. 반박할 수 있으면 해 보시죠.',
    ],
    rebut: [
      '{you} 측 주장은 감정에 호소할 뿐, 근거가 단 하나도 없습니다.',
      '"{yourClaim}"? 재판장님, 이건 진술이 아니라 희망 사항입니다.',
      '방금 {you} 씨 발언, 3분 전 발언이랑 앞뒤가 안 맞는데요?',
      '{you} 씨, 그 논리대로라면 이 자리의 모두가 피고인입니다.',
      '증거를 제출합니다. 단톡방 캡처, 영수증, 그리고 제 기억. 전부 제 편입니다.',
    ],
    factbomb: [
      '{you} 씨, {yourJab} 그런 말씀을 하시면 설득력이 없습니다.',
      '팩트만 말하겠습니다. 이 상황을 만든 사람, {you} 씨 맞잖아요.',
      '기록을 보시죠. {you} 씨는 지난번에도 똑같은 말로 빠져나갔습니다.',
    ],
    objection: [
      '이의 있음! 방금 그 발언은 명백한 말 바꾸기입니다!',
      '이의 있음! {you} 씨, 지금 증거도 없이 추측만 하고 있잖아요!',
      '이의 있음! 재판장님, 저 발언은 기록에서 삭제해 주십시오!',
    ],
    critical: [
      '결정적 증거를 제출합니다. "{yourClaim}"라고 해 놓고, 정작 본인은 반대로 행동했죠?',
      '{you} 씨, 하나만 묻죠. 입장이 바뀌었어도 똑같이 말했을까요? …대답을 못 하시네요.',
      '재판장님, 더 이상의 변론은 필요 없습니다. {you} 씨의 침묵이 곧 자백입니다.',
    ],
    finisher: [
      '이상으로 변론을 마칩니다. "{topic}", 이 사건의 진실은 이미 밝혀졌습니다.',
      '{you} 씨, 이제 그만 인정하시죠. 판결은 이미 나왔습니다.',
    ],
    weak: [
      '아, 아니 그게… 재판장님, 잠시 정회를 요청합니다…!',
      '그, 그건 정황 증거일 뿐입니다! …아마도요.',
    ],
  },
  factbomb: {
    normal: [
      '돌려 말 안 할게. {myClaim}. 이게 팩트야.',
      '{self} 말하는데, {myClaim}. 반박 시 네 말이 틀림.',
      '"{topic}"? 고민할 것도 없어. {myClaim}.',
      '시작부터 정리해 줄게. {myClaim}. 끝.',
    ],
    rebut: [
      '"{yourClaim}"? 그건 논리가 아니라 그냥 네 기분이잖아.',
      '{you:아}, 말이 길어진다는 건 할 말이 없다는 뜻이야.',
      '와, 방금 그 말 녹음해 둘걸. 앞뒤가 완전 반대네.',
      '그래서 근거가 뭔데? 네 느낌? 네 감? 네 바람?',
    ],
    factbomb: [
      '{you:아}, {yourJab} 그런 말은 좀 아니지 않냐?',
      '팩트 하나 줄게. 지난번에도 너 똑같이 우기다가 졌어.',
      '{you:아}, 너 이 얘기할 때마다 목소리만 커지는 거 알아?',
      '솔직히 말해 봐. 너도 속으로는 네가 틀린 거 알잖아.',
    ],
    objection: [
      '잠깐잠깐, 이의 있음! 방금 그거 말 바꾼 거 다 들었어.',
      '이의 있음! 그건 반박이 아니라 그냥 화제 돌리기야.',
    ],
    critical: [
      '{you:아}, 네 논리대로면 너부터 사과해야 돼. 계산 끝.',
      '정리해 줄게. 네 주장은 감정, 내 주장은 팩트. 끝.',
      '{you:아}, 지금 할 말 없어서 웃는 거 다 보여.',
    ],
    finisher: [
      '여기까지. "{topic}" 결론 났고, 너는 방금 KO당했어.',
      '{you:아}, 오늘은 그냥 인정하는 게 덜 아플 거야.',
    ],
    weak: [
      '아니… 그래도… 내 말에도 일리는 있잖아…?',
      '잠깐만, 나 지금 생각 정리 중이니까 기다려 봐.',
    ],
  },
  chaos: {
    normal: [
      '아 몰라~ {myClaim}! 이건 우주의 법칙임 ㅋㅋ',
      '{self} 선언한다. {myClaim}. 이의 제기는 안 받음~',
      '"{topic}"? 이걸 토론해야 돼? 당연히 내 말이 맞지 ㅋ',
      '다들 집중! {myClaim}. 박수 쳐 줘도 됨.',
    ],
    rebut: [
      '응~ 아니야~ "{yourClaim}" 그거 반사~',
      '{you} 말투 너무 킹받는데 내용은 더 킹받음 ㅋㅋ',
      '아 진짜? 근데 어쩌라고? 그래도 내가 맞음.',
      '{you:아}, 그거 세 살짜리 조카도 안 넘어갈 논리야.',
      '방금 그 말 단톡방에 박제할게~ 다들 보세요~',
    ],
    factbomb: [
      '{you:아}, {yourJab} 그런 말 하면 양심 어디 감?',
      '{you} 지난주에 한 말이랑 지금 한 말이 다른데~? 메모해 둠~',
      '팩트: {you} 지금 얼굴 빨개짐 ㅋㅋㅋ',
    ],
    objection: [
      '이의 있음!!! 이유는 없음!! 그냥 이의 있음!!',
      '삐빅! 이의 있음! 방금 그거 반칙임!',
    ],
    critical: [
      '{you:아}, 너 지금 말리는 중이야. 내가 아니라 너 혼자 ㅋㅋ',
      '잠깐, {you} 방금 자기 주장 스스로 반박한 거 알아? 고마워~',
      '{you:아}, 이쯤 되면 그냥 내 편 들어. 그게 덜 창피해.',
    ],
    finisher: [
      '끝~ "{topic}" 승자는 나! {you:은} 반성문 세 줄 제출하셈~',
      '{you:아}, GG 치자. 아니 GG는 내가 치는 거고 ㅋ',
    ],
    weak: [
      '아 몰라 몰라!! 안 들려~ 안 들려~',
      '이거 무효야! 다시 해! 삼세판!',
    ],
  },
};

const DMG = { normal: [4, 8], rebut: [8, 14], factbomb: [12, 19], objection: [10, 16], critical: [20, 29] };

const VERDICT = {
  court: [
    '{winner:은} "{winnerClaim}"라는 주장을 끝까지 흔들림 없이 밀고 나갔습니다. 반면 {loser:은} 결정적인 순간마다 말을 바꾸며 스스로 무너졌습니다. 본 법정은 {winner}의 손을 들어줍니다.',
    '증거, 논리, 태도. 세 가지 모두 {winner} 쪽이 한 수 위였습니다. {loser:은} 목소리는 컸지만 증거 제출에 실패했습니다.',
  ],
  factbomb: [
    '{winner:은} 팩트로 한 대씩 정확히 꽂아 넣었고, {loser:은} 감정으로 버티다 멘탈이 먼저 바닥났습니다. 반박 실패 횟수가 승부를 갈랐습니다.',
    '{loser}의 주장은 듣기엔 그럴듯했지만 근거가 없었고, {winner:은} 그 빈틈을 한 번도 놓치지 않았습니다. 깔끔한 팩트 승리입니다.',
  ],
  chaos: [
    '솔직히 둘 다 억지였지만, {winner}의 억지가 훨씬 당당했습니다. {loser:은} 막판에 "삼세판"을 외치는 순간 이미 진 겁니다.',
    '논리는 실종됐고 킹받음 지수만 폭발한 경기였습니다. 그래도 끝까지 웃으며 우긴 {winner:이} 최종 생존자입니다.',
  ],
};

const JUDGE_COMMENT = {
  court: ['땅! 땅! 땅! 본 법정은 이것으로 폐정합니다.', '이 판결에 불복하려면 아이스크림을 들고 오십시오.'],
  factbomb: ['오늘 팩트 폭격 피해액은 측정 불가입니다.', '뼈가 남아난 사람이 없는 경기였습니다.'],
  chaos: ['이 토론에서 얻은 건 없지만 아무튼 승자는 있습니다.', '심판도 중간에 살짝 킹받았음을 밝힙니다.'],
};

export const PENALTIES = [
  '다음 모임 커피 전원에게 쏘기',
  '승자에게 30초 동안 진심 어린 칭찬하기',
  '단톡방 프로필 사진을 하루 동안 승자가 골라 준 사진으로 바꾸기',
  '"제가 졌습니다" 셀카 찍어서 단톡방에 올리기',
  '다음 술자리 첫 잔 따르기 담당',
  '오늘 하루 승자 이름 뒤에 "님" 붙여 부르기',
  '편의점 아이스크림 하나 쏘기',
  '집에 갈 때까지 승자 말에 "네, 맞습니다"로 대답하기',
  '노래방에서 승자가 골라 준 첫 곡 부르기',
  '다음 약속 장소 예약 담당하기',
];

export function mockBattle({ fighters, config, round = 1 }) {
  const n = fighters.length;
  const mood = LINES[config.mood] ? config.mood : 'factbomb';
  const pool = LINES[mood];
  const rng = makeRng(`${config.topic}|${fighters.map((f) => f.name + f.claim).join('|')}|r${round}`);

  const scores = fighters.map((f) => {
    const s = f.stats;
    return s.logic * 1.2 + s.factbomb + s.mental * 0.8 + s.shameless * 0.6 + rng() * 70;
  });
  const order = scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  const winner = order[0];
  const loser = order[n - 1];

  const used = new Set();
  const pickLine = (type) => {
    const list = pool[type];
    const fresh = list.filter((l) => !used.has(l));
    const line = rng.pick(fresh.length ? fresh : list);
    used.add(line);
    return line;
  };

  const varsFor = (si, ti) => {
    const sp = fighters[si];
    const tg = fighters[ti];
    const spTrait = TRAITS.find((t) => t.id === sp.traits?.[0]);
    const tgTrait = TRAITS.find((t) => t.id === tg.traits?.[0]);
    return {
      me: sp.name,
      you: tg.name,
      topic: clip(config.topic, 34),
      myClaim: clip(sp.claim, 46).replace(/[.!?。]+$/, ''),
      yourClaim: clip(tg.claim, 30).replace(/[.!?。]+$/, ''),
      self: spTrait ? spTrait.self : rng.pick(GENERIC_SELF),
      yourJab: tgTrait ? tgTrait.jab : rng.pick(GENERIC_JAB),
    };
  };

  const total = n === 2 ? 10 : n === 3 ? 12 : 14;
  const turns = [];
  const start = rng.int(0, n - 1);

  for (let t = 0; t < total - 1; t++) {
    const speaker = (start + t) % n;
    let target;
    if (n === 2) target = 1 - speaker;
    else {
      const others = fighters.map((_, i) => i).filter((i) => i !== speaker);
      if (speaker !== loser && rng.chance(0.5)) target = loser;
      else if (speaker === loser && rng.chance(0.6)) target = winner;
      else target = rng.pick(others);
    }
    let type;
    if (t < n) type = 'normal';
    else {
      const sp = fighters[speaker].stats;
      const roll = rng() * 100;
      const critBoost = speaker === winner ? 14 : 0;
      if (speaker === loser && t > total * 0.6 && rng.chance(0.5)) type = 'weak';
      else if (roll < 12 + critBoost) type = 'critical';
      else if (roll < 26 + critBoost + (mood === 'court' ? 8 : 0)) type = 'objection';
      else if (roll < 50 + critBoost + sp.factbomb / 6) type = 'factbomb';
      else type = 'rebut';
    }
    const lineType = type;
    if (type === 'weak') type = 'rebut';
    const [a, b] = DMG[type];
    let damage = rng.int(a, b);
    if (lineType === 'weak') damage = rng.int(1, 4);
    turns.push({ speaker, target, type, damage, line: fill(pickLine(lineType), varsFor(speaker, target)) });
  }
  turns.push({ speaker: winner, target: loser, type: 'critical', damage: 30, line: fill(pickLine('finisher'), varsFor(winner, loser)) });

  const penalties = [];
  const pRng = makeRng(`p|${config.topic}|${round}`);
  while (penalties.length < 3) {
    const p = pRng.pick(PENALTIES);
    if (!penalties.includes(p)) penalties.push(p);
  }

  return {
    turns,
    verdict: {
      winner,
      loser,
      reason: fill(rng.pick(VERDICT[mood]), {
        winner: fighters[winner].name,
        loser: fighters[loser].name,
        winnerClaim: clip(fighters[winner].claim, 30).replace(/[.!?]+$/, ''),
      }),
      mvpQuote: null,
      penalties,
      judgeComment: rng.pick(JUDGE_COMMENT[mood]),
    },
  };
}

export const SAMPLE_PLAYERS = [
  { name: '민수', claim: '술값은 많이 마신 사람이 더 내는 게 맞다', bio: '27살, 해병대 전역, 영수증은 꼭 챙기는 편. 어제 소주 1병만 마심' },
  { name: '지훈', claim: '술자리는 무조건 n빵이 국룰이다', bio: '대학원생, 안경 씀, 어제 3병 마셨지만 기억 안 남. 게임 랭크 다이아' },
  { name: '서연', claim: '안주를 제일 많이 먹은 사람이 문제다', bio: '회사원 3년 차, 야근 중독, 맛집 리스트 300개 보유' },
  { name: '도윤', claim: '늦게 온 사람이 1차 계산하는 게 맞다', bio: '헬스 5년 차, 3대 400, 약속 시간은 칼같이 지킴' },
];
