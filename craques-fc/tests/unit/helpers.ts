import { demoCatalog } from '@/domain/catalog/index.ts';
import * as game from '@/domain/game.ts';
import type { ClubIdentity } from '@/domain/types.ts';

export const catalog = demoCatalog();

let n = 0;
export function makeCtx(now = new Date('2026-12-24T15:00:00Z')): game.Ctx {
  return { catalog, now, newId: () => `id-${String(++n).padStart(8, '0')}` };
}

export const IDENTITY: ClubIdentity = { name: 'Craques da Rua', shortName: 'CDR', primary: '#0a1530', secondary: '#d4a017', crest: 'escudo', symbol: 'estrela' };

export function newGame(ctx = makeCtx()) {
  return game.createNewGame({ nickname: 'Gui', identity: IDENTITY }, ctx);
}

export const cheapest = (exclude: string[] = []) =>
  [...catalog.market].filter((p) => !exclude.includes(p.id)).sort((a, b) => a.marketValue - b.marketValue || a.id.localeCompare(b.id))[0]!;
