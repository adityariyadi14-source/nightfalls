import { useEffect, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { ROLES, type RoleId } from '../../engine';
import { parseCard, type CardSkin } from '../lib/cosmetics';
import { CardBack } from './Skins';
import { RoleIcon, Icon } from './Icon';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ other players' Mafia cards
 * A player's card skin travels in their worn tag (after "^", lib/cosmetics.ts), so everyone can see it, but only
 * where a role may be seen: when a player dies or is executed (the card turns over to show the role), at the end
 * of the game, and among the Mafia, who already know each other. During play only its back shows. */

/** the plain back for a player with no card skin: the classified file */
function PlainBack() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden border border-line bg-panel" style={{ background: 'repeating-linear-gradient(135deg, rgb(var(--c-accent) / 0.08) 0 6px, transparent 6px 12px), rgb(var(--c-panel))' }}>
      <span className="text-accent"><Icon name="eye" size={18} strokeWidth={1.4} /></span>
    </div>
  );
}

/** A player's tile in the Mafia list, dressed in their card skin: its edge as the border, its paper (darkened, so
 *  the name stays readable) behind, a glow that grows with the constellation and, from C6, a slow sheen.
 *  Returns nothing for a player with no card skin. */
export function cardTile(tag?: string | null): { style: CSSProperties; sheen: boolean } | null {
  const c = parseCard(tag);
  if (!c) return null;
  const glow = 6 + c.cons * 4;
  return {
    style: {
      borderColor: c.skin.edge,
      borderWidth: c.cons >= 3 ? 2 : 1,
      background: `linear-gradient(rgba(10,8,12,0.66), rgba(10,8,12,0.8)), ${c.skin.back}`,
      boxShadow: `inset 0 0 0 1px ${c.skin.edge}44, 0 0 ${glow}px -2px ${c.skin.edge}${c.cons >= 4 ? 'cc' : '88'}`
    },
    sheen: c.cons >= 6
  };
}

/** a small card back beside a player: only for a player who wears a card skin */
export function CardChip({ tag, h = 26 }: { tag?: string | null; h?: number }) {
  const c = parseCard(tag);
  if (!c) return null;
  return (
    <span data-card-chip={c.def.id} title={t(c.def.name)} className="relative inline-block shrink-0 overflow-hidden rounded-[2px]" style={{ width: Math.round(h * 0.7), height: h, boxShadow: `0 0 0 1px ${c.skin.edge}, 0 0 8px ${c.skin.edge}66` }}>
      <CardBack skin={c.skin} compact cons={c.cons} />
    </span>
  );
}

/** the face of a role card, small */
/** the face of a role card, small, dressed in the owner's card skin: its paper behind, its edge round it */
function RoleFace({ role, skin, w }: { role: RoleId; skin?: CardSkin; w: number }) {
  const r = ROLES[role];
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden" style={{ background: skin ? `linear-gradient(rgba(8,6,10,0.62), rgba(8,6,10,0.78)), ${skin.back}` : 'rgb(var(--c-panel))', border: skin ? `${Math.max(2, Math.round(w / 28))}px solid ${skin.edge}` : `1px solid ${r.color}`, boxShadow: `inset 0 0 ${w / 4}px ${r.color}55` }}>
      <div className="truncate px-1 text-center font-bold uppercase" style={{ background: r.color, color: 'rgb(var(--c-bg))', fontSize: Math.max(7, w * 0.085), letterSpacing: '0.12em', padding: `${w * 0.03}px 2px` }}>{t(r.team === 'mafia' ? 'Mafia' : r.team === 'town' ? 'Town' : 'Neutral')}</div>
      <div className="flex flex-1 items-center justify-center" style={{ color: r.color, background: `radial-gradient(circle, ${r.color}26, transparent 70%)` }}><RoleIcon role={role} size={w * 0.42} /></div>
      <div className="truncate px-1 pb-1 text-center font-display uppercase leading-none" style={{ color: r.color, fontSize: Math.max(9, w * 0.16) }}>{t(r.name)}</div>
    </div>
  );
}

/**
 * A player's card, turning over: their own card skin (with its constellation) on the back, the role on the face.
 * `delay`: seconds before it turns; `turned`: already face up.
 */
export function RoleFlip({ tag, role, w = 72, delay = 0.6, turned = false, sound = true }: { tag?: string | null; role: RoleId; w?: number; delay?: number; turned?: boolean; sound?: boolean }) {
  const c = parseCard(tag);
  const [up, setUp] = useState(turned);
  useEffect(() => {
    if (turned) return;
    const id = setTimeout(() => { setUp(true); if (sound) sfx.cardSpin(); }, delay * 1000);
    return () => clearTimeout(id);
  }, []);
  const h = Math.round(w * 1.43);
  return (
    <div data-role-flip={role} className="shrink-0" style={{ width: w, height: h, perspective: 700 }}>
      <motion.div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }} initial={turned ? { rotateY: 180 } : { rotateY: 0, scale: 0.6, opacity: 0 }}
        animate={{ rotateY: up ? 180 : 0, scale: 1, opacity: 1 }} transition={{ rotateY: { duration: 0.8, ease: [0.3, 0.7, 0.2, 1] }, scale: { type: 'spring', stiffness: 260, damping: 18 }, opacity: { duration: 0.2 } }}>
        <div className="absolute inset-0 overflow-hidden rounded-[3px]" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', boxShadow: c ? `0 0 0 1px ${c.skin.edge}, 0 0 18px ${c.skin.edge}66` : undefined }}>
          {c ? <CardBack skin={c.skin} compact={w < 150} cons={c.cons} /> : <PlainBack />}
        </div>
        <div className="absolute inset-0 overflow-hidden rounded-[3px]" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)', boxShadow: c ? `0 0 12px ${c.skin.edge}88` : undefined }}>
          <RoleFace role={role} skin={c?.skin} w={w} />
        </div>
      </motion.div>
    </div>
  );
}
