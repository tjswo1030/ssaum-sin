import { useMemo } from 'react';
import { buildAvatarSvg } from '../lib/avatar.js';

export default function Avatar({ look, color, state = 'idle', flip = false, className = '', style }) {
  const svg = useMemo(() => buildAvatarSvg(look, { state, flip, color }), [look, state, flip, color]);
  return <div className={`avatar aspect-[212/224] ${className}`} style={style} dangerouslySetInnerHTML={{ __html: svg }} />;
}
