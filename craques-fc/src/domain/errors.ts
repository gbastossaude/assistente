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
  | 'QUIZ_INVALIDO'
  | 'PENALTI_INVALIDO'
  | 'TREINO_INDISPONIVEL'
  | 'ESTADIO_MAXIMO'
  | 'CAMPEONATO_INVALIDO'
  | 'ARQUIVO_INVALIDO'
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
  QUIZ_INVALIDO: 'Esta pergunta já foi respondida ou expirou. Peça uma nova!',
  PENALTI_INVALIDO: 'Esta disputa de pênaltis já terminou. Comece outra!',
  TREINO_INDISPONIVEL: 'Este jogador já treinou hoje. Deixe ele descansar!',
  ESTADIO_MAXIMO: 'Seu estádio já está no nível máximo.',
  CAMPEONATO_INVALIDO: 'Este campeonato não tem jogo para disputar agora.',
  ARQUIVO_INVALIDO: 'Este arquivo não é um progresso salvo do CRAQUES FC.',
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
