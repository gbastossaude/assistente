/**
 * Livro-razão de moedas (append-only).
 * Regras: valor inteiro e diferente de zero; saldo nunca negativo; cada lançamento
 * guarda o saldo resultante e o hash encadeado do anterior (detecta edição fora do jogo).
 * No modo online, a fonte da verdade é a tabela `transactions` no Postgres
 * (UPDATE/DELETE bloqueados por trigger) — este módulo espelha as mesmas regras.
 */
import { GameError } from './errors.ts';
import { hashHex } from './rng.ts';
import type { LedgerEntry, LedgerKind } from './types.ts';

export const GENESIS_HASH = '0000000000000000';

export interface Wallet {
  balance: number;
  ledger: LedgerEntry[];
}

function entryHash(e: Omit<LedgerEntry, 'hash'>): string {
  return hashHex(`${e.prevHash}|${e.seq}|${e.at}|${e.amount}|${e.balanceAfter}|${e.kind}|${e.ref ?? ''}|${e.description}`);
}

export function postEntry(
  wallet: Wallet,
  input: { id: string; at: string; amount: number; kind: LedgerKind; description: string; ref?: string | null },
): Wallet {
  if (!Number.isInteger(input.amount) || input.amount === 0) throw new GameError('VALOR_INVALIDO');
  const balanceAfter = wallet.balance + input.amount;
  if (balanceAfter < 0) throw new GameError('SALDO_INSUFICIENTE');
  const last = wallet.ledger[wallet.ledger.length - 1];
  const base: Omit<LedgerEntry, 'hash'> = {
    id: input.id,
    seq: (last?.seq ?? 0) + 1,
    at: input.at,
    amount: input.amount,
    balanceAfter,
    kind: input.kind,
    description: input.description,
    ref: input.ref ?? null,
    prevHash: last?.hash ?? GENESIS_HASH,
  };
  const entry: LedgerEntry = { ...base, hash: entryHash(base) };
  return { balance: balanceAfter, ledger: [...wallet.ledger, entry] };
}

/** Recalcula o saldo a partir do zero e confere o encadeamento. */
export function verifyLedger(wallet: Wallet): { ok: boolean; computedBalance: number; brokenAt?: number } {
  let balance = 0;
  let prev = GENESIS_HASH;
  for (let i = 0; i < wallet.ledger.length; i++) {
    const e = wallet.ledger[i]!;
    balance += e.amount;
    const { hash, ...rest } = e;
    if (e.seq !== i + 1 || e.prevHash !== prev || e.balanceAfter !== balance || balance < 0 || entryHash(rest) !== hash) {
      return { ok: false, computedBalance: balance, brokenAt: i };
    }
    prev = hash;
  }
  return { ok: balance === wallet.balance, computedBalance: balance };
}

export const LEDGER_KIND_LABEL: Record<LedgerKind, string> = {
  penaltis: 'Pênaltis',
  inicial: 'Bônus inicial',
  compra: 'Compra',
  venda: 'Venda',
  partida: 'Partida',
  missao: 'Missão',
  conquista: 'Conquista',
  repetida: 'Repetida',
  colecao: 'Coleção',
  estadio: 'Estádio',
  campeonato: 'Campeonato',
};
