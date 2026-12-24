/** Erros de regra de negócio com código estável (o servidor usa os MESMOS códigos). */
export type GameErrorCode =
  | 'SALDO_INSUFICIENTE'
  | 'JOGADOR_JA_NO_ELENCO'
  | 'JOGADOR_INEXISTENTE'
  | 'CARTA_INEXISTENTE'
  | 'CARTA_NA_ESCALACAO'
  | 'ELENCO_CHEIO'
  | 'ELENCO_MINIMO'
  | 'REQUISICAO_DUPLICADA'
  | 'VALOR_INVALIDO'
  | 'ESCALACAO_INVALIDA'
  | 'FORMACAO_INVALIDA'
  | 'PACOTE_INEXISTENTE'
  | 'MISSAO_INVALIDA'
  | 'MISSAO_NAO_CONCLUIDA'
  | 'RECOMPENSA_JA_RESGATADA'
  | 'PARTIDA_INVALIDA'
  | 'DECISAO_INVALIDA'
  | 'INDISPONIVEL_NO_MERCADO'
  | 'COLECAO_INCOMPLETA'
  | 'SEM_REPETIDAS'
  | 'LEDGER_CORROMPIDO'
  | 'NAO_AUTENTICADO'
  | 'QUIZ_BLOQUEADO'
  | 'QUIZ_LIMITE'
  | 'QUIZ_INVALIDO'
  | 'ERRO_SERVIDOR';

export const ERROR_MESSAGES: Record<GameErrorCode, string> = {
  SALDO_INSUFICIENTE: 'Moedas insuficientes para esta operação.',
  JOGADOR_JA_NO_ELENCO: 'Este jogador já está no seu elenco.',
  JOGADOR_INEXISTENTE: 'Jogador não encontrado.',
  CARTA_INEXISTENTE: 'Esta carta não está no seu elenco.',
  CARTA_NA_ESCALACAO: 'Tire o jogador do time titular antes de vendê-lo.',
  ELENCO_CHEIO: 'Seu elenco está cheio. Venda alguém para abrir espaço.',
  ELENCO_MINIMO: 'Seu elenco precisa ter jogadores suficientes para entrar em campo.',
  REQUISICAO_DUPLICADA: 'Esta operação já foi realizada.',
  VALOR_INVALIDO: 'Valor inválido.',
  ESCALACAO_INVALIDA: 'Escalação inválida.',
  FORMACAO_INVALIDA: 'Formação inválida.',
  PACOTE_INEXISTENTE: 'Pacote não encontrado.',
  MISSAO_INVALIDA: 'Missão não encontrada.',
  MISSAO_NAO_CONCLUIDA: 'Complete a missão antes de resgatar.',
  RECOMPENSA_JA_RESGATADA: 'Você já resgatou esta recompensa.',
  PARTIDA_INVALIDA: 'Partida inválida.',
  DECISAO_INVALIDA: 'Ação inválida durante a partida.',
  INDISPONIVEL_NO_MERCADO: 'Este jogador não está à venda.',
  COLECAO_INCOMPLETA: 'Complete a coleção para resgatar o prêmio.',
  SEM_REPETIDAS: 'Você não tem figurinhas repetidas deste jogador.',
  LEDGER_CORROMPIDO: 'Os registros de moedas foram alterados fora do jogo.',
  NAO_AUTENTICADO: 'Entre com a conta do responsável.',
  QUIZ_BLOQUEADO: 'Este nível do quiz ainda está bloqueado hoje.',
  QUIZ_LIMITE: 'As perguntas deste nível acabaram por hoje. Volte amanhã!',
  QUIZ_INVALIDO: 'Esta pergunta já foi respondida ou expirou. Peça uma nova!',
  ERRO_SERVIDOR: 'Algo deu errado. Tente de novo.',
};

export class GameError extends Error {
  readonly code: GameErrorCode;
  constructor(code: GameErrorCode, message?: string) {
    super(message ?? ERROR_MESSAGES[code]);
    this.code = code;
    this.name = 'GameError';
  }
}

export function isGameError(e: unknown): e is GameError {
  return e instanceof GameError || (typeof e === 'object' && e !== null && (e as { name?: string }).name === 'GameError');
}

/** Converte mensagem de erro vinda do Postgres ("SALDO_INSUFICIENTE: ...") em GameError. */
export function gameErrorFromMessage(message: string): GameError {
  const idx = message.indexOf(':');
  const code = (idx >= 0 ? message.slice(0, idx) : message).trim() as GameErrorCode;
  const detail = idx >= 0 ? message.slice(idx + 1).trim() : '';
  // mensagens do quiz vindas do servidor trazem detalhes úteis (ex.: quantos acertos faltam)
  if (code in ERROR_MESSAGES) return new GameError(code, code.startsWith('QUIZ_') && detail ? detail : undefined);
  return new GameError('ERRO_SERVIDOR', message);
}
