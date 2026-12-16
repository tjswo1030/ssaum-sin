// AI(또는 데모 모드)가 정한 외형 정보(look)를 SVG 캐릭터로 그려요.
// look 값은 모두 정해진 목록과 #hex 색으로 검증한 뒤에만 SVG에 들어가요.

export const LOOK_OPTIONS = {
  hair: ['short', 'spiky', 'buzz', 'long', 'ponytail', 'curly', 'bob', 'bald', 'mohawk'],
  eyes: ['normal', 'sharp', 'sleepy', 'sparkle', 'dot'],
  brows: ['angry', 'calm', 'worried', 'raised'],
  mouth: ['smirk', 'grin', 'flat', 'open', 'pout'],
  glasses: ['none', 'round', 'square', 'sunglasses'],
  hat: ['none', 'military', 'cap', 'headband', 'beanie', 'crown', 'graduation'],
  accessory: ['none', 'sweat', 'bandaid', 'mustache', 'earring', 'blush', 'scar'],
  outfit: ['suit', 'hoodie', 'uniform', 'tshirt', 'tank', 'robe'],
};

export const SKIN_TONES = ['#ffe0bd', '#f6cba0', '#e9b48a', '#d29a6c', '#b07a50', '#80522f'];
export const HAIR_COLORS = ['#1d1a1f', '#3a2a22', '#5e3b22', '#8a5a33', '#d6a648', '#c9c3cf', '#e0507f', '#3f6dff'];
export const OUTFIT_COLORS = ['#2a2f45', '#c8323c', '#2d6cdf', '#f0a020', '#3f7d4a', '#7b3fbf', '#e8e4dc', '#1f1d24', '#ff7a1a'];

const INK = '#1a1420';
const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeLook(raw, rng) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const look = {};
  for (const [key, options] of Object.entries(LOOK_OPTIONS)) {
    const v = typeof src[key] === 'string' ? src[key].trim().toLowerCase() : '';
    look[key] = options.includes(v) ? v : rng.pick(key === 'glasses' || key === 'hat' || key === 'accessory' ? [...options, 'none', 'none'] : options);
  }
  look.skin = HEX.test(src.skin) ? src.skin : rng.pick(SKIN_TONES);
  look.hairColor = HEX.test(src.hairColor) ? src.hairColor : rng.pick(HAIR_COLORS);
  look.outfitColor = HEX.test(src.outfitColor) ? src.outfitColor : rng.pick(OUTFIT_COLORS);
  return look;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * (1 + amt))));
  return '#' + [ch(16), ch(8), ch(0)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

const st = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

function body(look, color) {
  const o = look.outfitColor;
  const dk = shade(o, -0.35);
  const base = `<path d="M18 222 C18 176 52 154 100 154 C148 154 182 176 182 222 Z" fill="${look.outfit === 'tank' ? look.skin : o}" ${st()}/>`;
  switch (look.outfit) {
    case 'suit':
      return base +
        `<path d="M84 154 L100 198 L116 154 Z" fill="#f4f1ea" ${st(2.5)}/>` +
        `<path d="M96 160 L104 160 L107 192 L100 202 L93 192 Z" fill="${color}" ${st(2.5)}/>` +
        `<path d="M84 154 L70 172 L95 205 Z" fill="${dk}" ${st(2.5)}/>` +
        `<path d="M116 154 L130 172 L105 205 Z" fill="${dk}" ${st(2.5)}/>`;
    case 'hoodie':
      return base +
        `<path d="M60 164 C66 140 134 140 140 164 C126 176 74 176 60 164 Z" fill="${dk}" ${st(2.5)}/>` +
        `<path d="M90 170 L88 198 M110 170 L112 198" ${st(2.5)} fill="none"/>` +
        `<circle cx="88" cy="200" r="3" fill="#fff" ${st(2)}/><circle cx="112" cy="200" r="3" fill="#fff" ${st(2)}/>`;
    case 'uniform': {
      const lt = shade(o, 0.25);
      return base +
        `<ellipse cx="50" cy="196" rx="14" ry="8" fill="${dk}"/><ellipse cx="146" cy="186" rx="16" ry="9" fill="${lt}"/>` +
        `<ellipse cx="78" cy="208" rx="12" ry="6" fill="${lt}"/><ellipse cx="128" cy="212" rx="13" ry="6" fill="${dk}"/>` +
        `<path d="M82 154 L100 172 L90 184 Z M118 154 L100 172 L110 184 Z" fill="${dk}" ${st(2.5)}/>` +
        `<rect x="116" y="190" width="30" height="10" rx="2" fill="#f4f1ea" ${st(2)}/>`;
    }
    case 'tank':
      return base +
        `<path d="M60 222 C62 188 76 168 84 158 Q100 176 116 158 C124 168 138 188 140 222 Z" fill="${o}" ${st()}/>` +
        `<path d="M48 196 Q56 186 66 190 M152 196 Q144 186 134 190" fill="none" ${st(2.5)}/>`;
    case 'robe':
      return `<path d="M18 222 C18 176 52 154 100 154 C148 154 182 176 182 222 Z" fill="#1f1d26" ${st()}/>` +
        `<path d="M84 155 L100 182 L116 155 Z" fill="#fff" ${st(2.5)}/>` +
        `<path d="M100 182 L100 222" ${st(2)} />`;
    default: // tshirt
      return base +
        `<path d="M83 155 Q100 174 117 155" fill="none" ${st(2.5)}/>` +
        `<circle cx="100" cy="198" r="9" fill="${color}" ${st(2.5)}/>`;
  }
}

function hairBack(look) {
  const c = look.hairColor;
  switch (look.hair) {
    case 'long':
      return `<path d="M48 92 C42 38 158 38 152 92 L160 188 C138 202 62 202 40 188 Z" fill="${c}" ${st()}/>`;
    case 'bob':
      return `<path d="M46 92 C42 40 158 40 154 92 L156 140 C144 148 132 142 132 142 L68 142 C68 142 56 148 44 140 Z" fill="${c}" ${st()}/>`;
    case 'ponytail':
      return `<path d="M138 58 C182 56 184 124 160 156 C166 112 152 86 134 80 Z" fill="${c}" ${st()}/><circle cx="146" cy="64" r="7" fill="#ff5a7a" ${st(2.5)}/>`;
    default:
      return '';
  }
}

function hairFront(look) {
  const c = look.hairColor;
  switch (look.hair) {
    case 'short':
      return `<path d="M52 92 C48 50 72 34 100 34 C130 34 154 50 148 92 C142 72 128 62 104 64 C84 60 64 70 52 92 Z" fill="${c}" ${st()}/>`;
    case 'spiky':
      return `<path d="M50 94 L44 58 L62 66 L58 34 L80 52 L88 22 L102 46 L118 20 L122 50 L144 32 L140 64 L158 56 L150 94 C140 74 124 64 100 66 C78 64 60 74 50 94 Z" fill="${c}" ${st()}/>`;
    case 'buzz':
      return `<path d="M54 84 C52 52 74 40 100 40 C126 40 148 52 146 84 C138 66 122 60 100 60 C78 60 62 66 54 84 Z" fill="${c}" opacity=".92" ${st(2.5)}/>`;
    case 'long':
      return `<path d="M52 98 C46 46 76 32 100 32 C126 32 156 46 148 98 C146 76 134 60 118 58 C110 70 92 72 76 66 C64 72 56 84 52 98 Z" fill="${c}" ${st()}/>`;
    case 'ponytail':
      return `<path d="M52 90 C48 50 72 34 100 34 C130 34 154 50 148 90 C136 70 120 62 100 62 C80 62 64 70 52 90 Z" fill="${c}" ${st()}/>`;
    case 'curly': {
      let s = `<path d="M54 86 C52 50 74 38 100 38 C126 38 148 50 146 86 Z" fill="${c}" ${st()}/>`;
      const pts = [[54, 82], [52, 64], [62, 48], [78, 38], [96, 34], [114, 36], [130, 44], [142, 58], [148, 76]];
      for (const [x, y] of pts) s += `<circle cx="${x}" cy="${y}" r="13" fill="${c}" ${st(2.5)}/>`;
      return s + `<path d="M58 78 C70 66 130 66 142 78 L142 90 C130 76 70 76 58 90 Z" fill="${c}"/>`;
    }
    case 'bob':
      return `<path d="M52 90 C50 48 74 36 100 36 C126 36 150 48 148 90 Q100 72 52 90 Z" fill="${c}" ${st()}/>`;
    case 'bald':
      return `<ellipse cx="80" cy="56" rx="11" ry="5" fill="#fff" opacity=".45" transform="rotate(-22 80 56)"/>` +
        `<path d="M52 98 C50 88 54 82 58 80 L60 100 Z M148 98 C150 88 146 82 142 80 L140 100 Z" fill="${c}" ${st(2)}/>`;
    case 'mohawk':
      return `<path d="M86 64 L82 20 L95 34 L100 10 L106 34 L119 20 L114 64 Z" fill="${c}" ${st()}/>`;
    default:
      return '';
  }
}

function hat(look, color) {
  switch (look.hat) {
    case 'military':
      return `<path d="M50 76 C50 38 150 38 150 76 Z" fill="#4b5d3a" ${st()}/>` +
        `<rect x="50" y="66" width="100" height="12" fill="#37462a" ${st(2.5)}/>` +
        `<path d="M42 78 Q100 92 158 78 L162 87 Q100 104 38 87 Z" fill="#2c3822" ${st()}/>` +
        `<path d="M100 44 L104 53 L114 53 L106 59 L109 69 L100 63 L91 69 L94 59 L86 53 L96 53 Z" fill="#ffd23f" ${st(1.8)}/>`;
    case 'cap': {
      const dk = shade(color, -0.35);
      return `<path d="M52 78 C50 34 150 34 148 78 Z" fill="${color}" ${st()}/>` +
        `<path d="M52 74 Q100 86 150 74 Q172 78 178 90 Q118 98 52 84 Z" fill="${dk}" ${st()}/>` +
        `<circle cx="100" cy="36" r="5" fill="${dk}" ${st(2)}/>`;
    }
    case 'headband':
      return `<path d="M146 76 Q174 68 190 86 Q170 82 150 88 Z" fill="${color}" ${st(2.5)}/>` +
        `<path d="M148 82 Q172 92 182 112 Q162 98 146 90 Z" fill="${color}" ${st(2.5)}/>` +
        `<path d="M51 74 Q100 60 149 74 L149 87 Q100 74 51 87 Z" fill="${color}" ${st()}/>` +
        `<circle cx="100" cy="74" r="6" fill="#fff" ${st(2)}/>`;
    case 'beanie': {
      const dk = shade(color, -0.3);
      return `<path d="M50 82 C46 28 154 28 150 82 Z" fill="${color}" ${st()}/>` +
        `<rect x="47" y="70" width="106" height="17" rx="7" fill="${dk}" ${st()}/>` +
        `<circle cx="100" cy="30" r="11" fill="#f4f1ea" ${st()}/>`;
    }
    case 'crown':
      return `<path d="M62 64 L58 28 L80 46 L100 18 L120 46 L142 28 L138 64 Z" fill="#ffd23f" ${st()}/>` +
        `<circle cx="100" cy="50" r="5" fill="#ff3b47" ${st(2)}/><circle cx="78" cy="56" r="4" fill="#2f86ff" ${st(2)}/><circle cx="122" cy="56" r="4" fill="#2f86ff" ${st(2)}/>`;
    case 'graduation':
      return `<path d="M64 60 L64 80 Q100 92 136 80 L136 60 Z" fill="#1f1d26" ${st()}/>` +
        `<path d="M36 54 L100 34 L164 54 L100 74 Z" fill="#26232e" ${st()}/>` +
        `<path d="M100 54 L150 62 L152 88" fill="none" stroke="#ffd23f" stroke-width="3"/><circle cx="152" cy="91" r="4" fill="#ffd23f"/>`;
    default:
      return '';
  }
}

function eyes(kind) {
  const d = INK;
  switch (kind) {
    case 'sharp':
      return `<path d="M70 96 Q81 85 92 93 Q81 100 70 96 Z" fill="${d}"/><path d="M130 96 Q119 85 108 93 Q119 100 130 96 Z" fill="${d}"/>` +
        `<circle cx="84" cy="92" r="1.8" fill="#fff"/><circle cx="116" cy="92" r="1.8" fill="#fff"/>`;
    case 'sleepy':
      return `<path d="M71 93 L91 93 Q81 103 71 93 Z" fill="${d}"/><path d="M109 93 L129 93 Q119 103 109 93 Z" fill="${d}"/>` +
        `<path d="M70 92 L92 92 M108 92 L130 92" ${st(3)}/>`;
    case 'sparkle':
      return `<ellipse cx="81" cy="94" rx="8" ry="10" fill="${d}"/><ellipse cx="119" cy="94" rx="8" ry="10" fill="${d}"/>` +
        `<circle cx="84" cy="90" r="3.2" fill="#fff"/><circle cx="122" cy="90" r="3.2" fill="#fff"/><circle cx="78" cy="98" r="1.6" fill="#fff"/><circle cx="116" cy="98" r="1.6" fill="#fff"/>`;
    case 'dot':
      return `<circle cx="81" cy="94" r="4" fill="${d}"/><circle cx="119" cy="94" r="4" fill="${d}"/>`;
    case 'hurt':
      return `<path d="M73 87 L88 94 L73 101" fill="none" ${st(4)}/><path d="M127 87 L112 94 L127 101" fill="none" ${st(4)}/>`;
    default:
      return `<ellipse cx="81" cy="94" rx="5.5" ry="7.5" fill="${d}"/><ellipse cx="119" cy="94" rx="5.5" ry="7.5" fill="${d}"/>` +
        `<circle cx="83" cy="91" r="2" fill="#fff"/><circle cx="121" cy="91" r="2" fill="#fff"/>`;
  }
}

function brows(kind, color) {
  const s = `fill="none" stroke="${color}" stroke-width="5.5" stroke-linecap="round"`;
  switch (kind) {
    case 'angry': return `<path d="M69 79 L92 87 M131 79 L108 87" ${s}/>`;
    case 'worried': return `<path d="M70 85 L91 78 M130 85 L109 78" ${s}/>`;
    case 'raised': return `<path d="M70 79 Q81 71 92 78 M108 78 Q119 71 130 79" ${s}/>`;
    default: return `<path d="M71 82 Q81 78 91 82 M109 82 Q119 78 129 82" ${s}/>`;
  }
}

function mouth(kind) {
  switch (kind) {
    case 'grin':
      return `<path d="M83 119 Q100 142 117 119 Z" fill="#6b1f2a" ${st(3)}/><path d="M86 121 L114 121 L111 127 L89 127 Z" fill="#fff"/>`;
    case 'flat':
      return `<path d="M89 125 L111 125" ${st(4)}/>`;
    case 'open':
      return `<ellipse cx="100" cy="126" rx="11" ry="13" fill="#5a1420" ${st(3)}/><ellipse cx="100" cy="133" rx="7" ry="4" fill="#ff6b81"/>`;
    case 'pout':
      return `<path d="M93 127 Q100 119 107 127" fill="none" ${st(4)}/>`;
    case 'wave':
      return `<path d="M85 128 Q90 121 95 128 Q100 135 105 128 Q110 121 115 128" fill="none" ${st(3.5)}/>`;
    default: // smirk
      return `<path d="M87 124 Q101 131 114 118" fill="none" ${st(4)}/>`;
  }
}

function glasses(kind) {
  switch (kind) {
    case 'round':
      return `<circle cx="81" cy="94" r="13" fill="#ffffff22" ${st(3.5)}/><circle cx="119" cy="94" r="13" fill="#ffffff22" ${st(3.5)}/>` +
        `<path d="M94 93 Q100 89 106 93 M68 91 L55 89 M132 91 L145 89" fill="none" ${st(3)}/>`;
    case 'square':
      return `<rect x="66" y="84" width="30" height="21" rx="4" fill="#ffffff22" ${st(3.5)}/><rect x="104" y="84" width="30" height="21" rx="4" fill="#ffffff22" ${st(3.5)}/>` +
        `<path d="M96 92 L104 92 M66 90 L55 88 M134 90 L145 88" fill="none" ${st(3)}/>`;
    case 'sunglasses':
      return `<path d="M64 86 L97 86 L95 100 Q90 108 78 106 Q66 104 64 94 Z" fill="#111" ${st(3)}/><path d="M136 86 L103 86 L105 100 Q110 108 122 106 Q134 104 136 94 Z" fill="#111" ${st(3)}/>` +
        `<path d="M97 88 L103 88 M64 88 L55 86 M136 88 L145 86" ${st(3)}/><path d="M70 90 L78 90" stroke="#fff" stroke-width="2.5" opacity=".7" stroke-linecap="round"/>`;
    default:
      return '';
  }
}

function accessory(kind, look) {
  switch (kind) {
    case 'sweat':
      return `<path d="M148 60 Q157 76 148 81 Q139 76 148 60 Z" fill="#7fd3ff" ${st(2)}/>`;
    case 'bandaid':
      return `<g transform="rotate(-25 124 112)"><rect x="113" y="108" width="24" height="9" rx="3" fill="#f2c48d" ${st(2)}/><circle cx="122" cy="112.5" r="1" fill="${INK}"/><circle cx="128" cy="112.5" r="1" fill="${INK}"/></g>`;
    case 'mustache':
      return `<path d="M83 114 Q92 106 100 112 Q108 106 117 114 Q108 120 100 116 Q92 120 83 114 Z" fill="${look.hairColor}" ${st(2.5)}/>`;
    case 'earring':
      return `<circle cx="147" cy="110" r="4.5" fill="#ffd23f" ${st(2)}/>`;
    case 'blush':
      return `<ellipse cx="72" cy="111" rx="8" ry="4.5" fill="#ff6b8a" opacity=".5"/><ellipse cx="128" cy="111" rx="8" ry="4.5" fill="#ff6b8a" opacity=".5"/>`;
    case 'scar':
      return `<path d="M66 80 L84 106 M70 90 L77 86 M74 97 L81 93" fill="none" stroke="#9c3b45" stroke-width="3" stroke-linecap="round"/>`;
    default:
      return '';
  }
}

export function buildAvatarSvg(look, { state = 'idle', flip = false, color = '#ff3b47' } = {}) {
  let e = look.eyes;
  let m = look.mouth;
  let b = look.brows;
  let extra = '';
  let aura = '';
  if (state === 'attack') {
    m = 'open';
    b = 'angry';
    aura = `<circle cx="100" cy="112" r="98" fill="${color}" opacity=".22"/>`;
  } else if (state === 'hit') {
    e = 'hurt';
    m = 'open';
    b = 'worried';
    extra = accessory('sweat', look);
  } else if (state === 'lose') {
    e = 'hurt';
    m = 'wave';
    b = 'worried';
    extra = `<path d="M76 102 Q72 120 78 134 M124 102 Q128 120 122 134" fill="none" stroke="#7fd3ff" stroke-width="5" stroke-linecap="round" opacity=".9"/>` + accessory('sweat', look);
  } else if (state === 'win') {
    m = 'grin';
    b = 'raised';
    if (e === 'sleepy' || e === 'hurt') e = 'sparkle';
    aura = `<circle cx="100" cy="112" r="98" fill="#ffd400" opacity=".2"/>`;
  }
  const glassesOn = look.glasses !== 'none' && !(state === 'hit' && look.glasses === 'sunglasses');
  const parts = [
    aura,
    body(look, color),
    hairBack(look),
    `<path d="M86 128 L86 158 L114 158 L114 128 Z" fill="${look.skin}" ${st()}/>`,
    `<path d="M86 140 Q100 150 114 140 L114 132 L86 132 Z" fill="#000" opacity=".12"/>`,
    `<circle cx="54" cy="98" r="10" fill="${look.skin}" ${st()}/><circle cx="146" cy="98" r="10" fill="${look.skin}" ${st()}/>`,
    `<ellipse cx="100" cy="92" rx="46" ry="52" fill="${look.skin}" ${st()}/>`,
    `<path d="M58 112 Q100 152 142 112 Q100 140 58 112 Z" fill="#000" opacity=".07"/>`,
    look.accessory === 'blush' ? accessory('blush', look) : '',
    eyes(e),
    brows(b, look.hair === 'bald' ? '#3a2a22' : look.hairColor),
    `<path d="M100 101 Q95 111 101 113" fill="none" stroke="#00000055" stroke-width="2.5" stroke-linecap="round"/>`,
    look.accessory === 'mustache' ? '' : mouth(m),
    glassesOn ? glasses(look.glasses) : '',
    hairFront(look),
    hat(look, color),
    ['blush', 'mustache'].includes(look.accessory) ? '' : accessory(look.accessory, look),
    look.accessory === 'mustache' ? accessory('mustache', look) + mouth(m === 'smirk' ? 'flat' : m) : '',
    extra,
  ].join('');
  const tf = flip ? ' transform="translate(200 0) scale(-1 1)"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 212 224" width="100%" height="100%"><g${tf}>${parts}</g></svg>`;
}
