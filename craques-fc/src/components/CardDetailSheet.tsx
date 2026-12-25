import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Sheet } from './ui/Sheet.tsx';
import { Button } from './ui/Button.tsx';
import { Coins } from './ui/Coins.tsx';
import { PlayerCard, RarityTag, flagOf, nationName } from './PlayerCard.tsx';
import { AttributeBars } from './AttributeBars.tsx';
import { ComparePlayers } from './ComparePlayers.tsx';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo, newRequestId } from '@/hooks/useDerived.ts';
import { cardSellPrice } from '@/domain/game.ts';
import { cardAttributes } from '@/domain/squad.ts';
import { POSITION_LABEL } from '@/domain/positions.ts';
import { ECONOMY, xpForLevel, MAX_CARD_LEVEL } from '@/domain/economy.ts';

const ORIGIN: Record<string, string> = { inicial: 'Academia (elenco inicial)', pacote: 'Pacote de figurinhas', mercado: 'Mercado', recompensa: 'Recompensa', academia: 'Academia', quiz: 'Quiz Escolar', nivel: 'Subida de nível do clube' };

/** Detalhes de uma carta do elenco: atributos, evolução, histórico, comparar e vender. */
export function CardDetailSheet({ cardId, onClose }: { cardId: string | null; onClose: () => void }) {
  const { state, catalog, run, busy } = useReadyGame();
  const { resolved } = useSquadInfo();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'info' | 'compare' | 'sell'>('info');
  const [compareWith, setCompareWith] = useState<string | null>(null);
  const rc = cardId ? resolved.get(cardId) : undefined;
  const close = () => {
    setMode('info');
    setCompareWith(null);
    onClose();
  };
  if (!rc) return <Sheet open={false} onClose={close}>{null}</Sheet>;
  const { card, player, overall } = rc;
  const isStarter = state.lineup.starters.includes(card.id);
  const price = cardSellPrice(card, { catalog });
  const tooFew = state.cards.length - 1 < ECONOMY.minSquadSize;
  const history = state.history.filter((h) => h.cardId === card.id || (h.playerId === player.id && !h.cardId));
  const other = compareWith ? resolved.get(compareWith) : undefined;

  return (
    <Sheet open={!!cardId} onClose={close} title={player.name}>
      {mode === 'info' && (
        <div className="space-y-4">
          <div className="flex gap-4">
            <PlayerCard player={{ ...player, attributes: cardAttributes(player, card) }} overall={overall} level={card.level} size="md" />
            <div className="min-w-0 flex-1 space-y-1 text-sm">
              <RarityTag rarity={player.rarity} />
              <p>
                <span className="text-graphite-300">Posição:</span> {POSITION_LABEL[player.position]}
              </p>
              <p>
                <span className="text-graphite-300">Seleção:</span> {flagOf(player.nationality)} {nationName(player.nationality)}
              </p>
              <p className="truncate">
                <span className="text-graphite-300">Clube:</span> {player.club}
              </p>
              <p>
                {player.category === 'historico' ? (
                  <span className="text-graphite-300">Lenda do futebol</span>
                ) : (
                  <>
                    <span className="text-graphite-300">Idade:</span> {player.source === 'real' ? `~${player.age}` : player.age}
                  </>
                )}{' '}
                · <span className="text-graphite-300">Potencial:</span> {player.potential}
              </p>
              <p>
                <span className="text-graphite-300">Origem:</span> {ORIGIN[card.origin]}
              </p>
              <p className="text-gold-300">
                <span className="text-graphite-300">Valor:</span> <Coins value={player.marketValue} size={14} />
              </p>
            </div>
          </div>
          {player.source === 'real' && (
            <p className="rounded-2xl bg-cyan-400/10 p-3 text-xs text-cyan-100">
              ⭐ Jogador real. O desenho é uma ilustração do jogo e o overall e os atributos são estimativas do CRAQUES FC, não dados oficiais nem atualizados.
              {player.league.includes('referência') && ` Elenco do ${player.club} de referência (temporada 2025/26): pode ter mudado. Sem escudo nem uniforme oficial.`}
            </p>
          )}
          <div className="rounded-2xl bg-black/25 p-3">
            <div className="mb-1 flex justify-between text-sm font-bold">
              <span>Nível {card.level}</span>
              <span className="text-graphite-300">{card.level >= MAX_CARD_LEVEL ? 'Nível máximo' : `${card.xp}/${xpForLevel(card.level)} XP`}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-black/40">
              <div className="h-full bg-gradient-to-r from-pitch-400 to-gold-400" style={{ width: card.level >= MAX_CARD_LEVEL ? '100%' : `${(card.xp / xpForLevel(card.level)) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-graphite-300">Ganha XP jogando partidas, treinando e com figurinhas repetidas. Cada nível dá +1 de overall (até o potencial).</p>
          </div>
          <AttributeBars attributes={cardAttributes(player, card)} trained={card.training} />
          {history.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-bold text-gold-400">Histórico da carta</p>
              <ul className="space-y-1 text-xs text-graphite-300">
                {history.slice(0, 6).map((h) => (
                  <li key={h.id}>
                    {new Date(h.at).toLocaleDateString('pt-BR')} — {h.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <Button variant="navy" size="sm" onClick={() => setMode('compare')}>
              Comparar
            </Button>
            <Button
              variant="navy"
              size="sm"
              onClick={() => {
                close();
                navigate('/escalacao');
              }}
            >
              Escalação
            </Button>
            <Button variant="danger" size="sm" onClick={() => setMode('sell')}>
              Vender
            </Button>
          </div>
        </div>
      )}

      {mode === 'compare' && (
        <div className="space-y-3">
          {other ? (
            <ComparePlayers a={player} b={other.player} overallA={overall} overallB={other.overall} />
          ) : (
            <>
              <p className="text-sm text-graphite-300">Escolha um jogador do seu elenco para comparar:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[...resolved.values()]
                  .filter((x) => x.card.id !== card.id)
                  .sort((a, b) => b.overall - a.overall)
                  .map((x) => (
                    <PlayerCard key={x.card.id} player={x.player} overall={x.overall} size="xs" onClick={() => setCompareWith(x.card.id)} />
                  ))}
              </div>
            </>
          )}
          <Button variant="ghost" className="w-full" onClick={() => (other ? setCompareWith(null) : setMode('info'))}>
            Voltar
          </Button>
        </div>
      )}

      {mode === 'sell' && (
        <div className="space-y-4 text-center">
          <PlayerCard player={player} overall={overall} level={card.level} size="sm" />
          {isStarter ? (
            <p className="rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">{player.name} é titular. Tire-o do time na escalação antes de vender.</p>
          ) : tooFew ? (
            <p className="rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">Seu elenco precisa ter pelo menos {ECONOMY.minSquadSize} jogadores.</p>
          ) : (
            <>
              <p className="text-lg">
                Vender <b>{player.name}</b> por <span className="text-gold-300"><Coins value={price} /></span>?
              </p>
              <p className="text-xs text-graphite-300">Saldo depois da venda: {(state.wallet.balance + price).toLocaleString('pt-BR')} moedas. A figurinha continua no seu álbum.</p>
            </>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setMode('info')}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              disabled={isStarter || tooFew || busy}
              onClick={async () => {
                const r = await run((b) => b.sell(card.id, newRequestId()), { success: `${player.name} vendido!` });
                if (r) close();
              }}
            >
              Confirmar venda
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
