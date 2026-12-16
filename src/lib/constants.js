export const MOODS = [
  { id: 'court', label: '진지한 법정 공방', short: '법정 공방', desc: '증거와 논리로 맞붙는 정통 재판' },
  { id: 'factbomb', label: '팩폭 난무', short: '팩폭 난무', desc: '뼈 때리는 팩트가 쏟아지는 난타전' },
  { id: 'chaos', label: '킹받는 막장 토론', short: '막장 토론', desc: '억지, 말꼬리 잡기, 유치함 대잔치' },
];

export const PLAYER_COLORS = [
  { main: '#ff3b47', dark: '#7d0f19', tag: 'P1' },
  { main: '#2f86ff', dark: '#0d327a', tag: 'P2' },
  { main: '#ffb31a', dark: '#7a4c00', tag: 'P3' },
  { main: '#b04dff', dark: '#4f137f', tag: 'P4' },
];

export const STATS = [
  { key: 'logic', label: '논리력' },
  { key: 'shameless', label: '뻔뻔함' },
  { key: 'factbomb', label: '팩폭력' },
  { key: 'mental', label: '멘탈' },
];

export const TOPIC_EXAMPLES = [
  '어제 술값, 왜 민수가 더 내야 하는가?',
  '애인 친구한테 깻잎 떼 줘도 된다 vs 안 된다',
  '탕수육은 부먹이냐 찍먹이냐',
  '단톡방 읽씹, 유죄인가 무죄인가',
  '여행 계획은 무조건 J가 짜야 한다',
  '민트초코는 음식인가 치약인가',
];

export const TURN_TYPES = ['normal', 'rebut', 'factbomb', 'objection', 'critical'];

export const TYPE_FX = {
  rebut: { text: '반박!', color: '#2f86ff' },
  factbomb: { text: '팩트 폭격!', color: '#ff3b47' },
  objection: { text: '이의 있음!', color: '#ffd400' },
  critical: { text: '치명타!', color: '#ff3b47' },
};

export const MAX_HP = 100;
