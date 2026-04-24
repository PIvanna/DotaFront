const OPENDOTA_HERO_CDN =
  'https://api.opendota.com/apps/dota2/images/dota_react/heroes';

/**
 * Портрет героя: `npc_dota_hero_antimage` → OpenDota CDN, або повний URL як є.
 */
export function heroPortraitUrl(heroIcon?: string | null): string | undefined {
  if (!heroIcon?.trim()) return undefined;
  const raw = heroIcon.trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const key = raw.replace(/^npc_dota_hero_/i, '').toLowerCase();
  if (!key) return undefined;
  return `${OPENDOTA_HERO_CDN}/${key}.png`;
}
