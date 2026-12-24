# Segurança, proteção infantil e LGPD

## Proteção da criança

* **A conta é do responsável.** No modo online, quem cria o login é um adulto, que declara
  ser maior de idade e aceita o termo, com a versão do consentimento registrada (LGPD art. 14).
* A criança só informa um **apelido**. Não pedimos nome completo, foto, escola ou localização.
* **Área do responsável protegida por PIN** (4 a 6 números):
  * hash PBKDF2 no aparelho, bcrypt no servidor;
  * bloqueio de 5 minutos após 5 erros;
  * mudar limites ou liberar tempo **exige o PIN no servidor**. Um PIN errado conta para o
    bloqueio, mesmo por esse caminho (há teste para isso).
* **Limite diário de uso**, opcional, com tela de “Hora do intervalo”. Só um adulto, com o
  PIN, libera mais tempo.
* **Não existe:** chat, contato com outras pessoas, perfis públicos, anúncios, compras com
  dinheiro real ou apostas.
* **Pacotes:** só são ganhos com atividades do jogo e nunca são vendidos, nem por moedas do
  jogo. As chances são públicas na tela do álbum.
  * ⚖️ *Recomendação:* antes de lançar, faça uma **revisão jurídica** sobre caixas de
    recompensa aleatórias para crianças no Brasil (ECA e normas recentes sobre ambientes
    digitais infantis), mesmo sem dinheiro real. Se necessário, troque o sorteio por
    recompensas fixas.

## Integridade do jogo (modo online)

* O app **não escreve em nenhuma tabela**: privilégios revogados e RLS em todas as tabelas.
* Cada usuário lê só os próprios dados.
* Saldo:
  * só muda por lançamentos no ledger, que é imutável;
  * nunca fica negativo (CHECK e validação);
  * um gatilho impede alteração direta.
* Idempotência por `request_id`: um clique duplo não cobra duas vezes.
* Partidas:
  * o seed é gerado no servidor;
  * o resultado é **recalculado pela Edge Function**;
  * só a `service_role` grava o resultado;
  * abandonar a partida conta W.O.
* Quiz:
  * o gabarito fica só no servidor;
  * cada resposta vale uma única vez;
  * pular uma pergunta conta como erro;
  * há limites diários de perguntas e prêmios.
* Auditoria (`audit_log`), imutável, de todas as operações relevantes.
* Chaves:
  * o app usa apenas a chave pública (anon);
  * a `service_role` existe só nas Edge Functions;
  * o `.env.example` alerta para isso.
* Cabeçalhos HTTP (`netlify.toml`): CSP, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`.

## Limitação conhecida: modo demonstração

Sem servidor, as regras rodam no aparelho e os dados ficam no `localStorage`. Alguém com as
ferramentas do navegador pode alterá-los.

**Mitigação:**
* o ledger é encadeado por hash e conferido a cada carregamento;
* qualquer alteração exibe um aviso vermelho.

Ainda assim, **proteção real só existe no modo online**. No modo demonstração, o gabarito do
quiz também está no aparelho.

## LGPD

* **Dados coletados** (online):
  * e-mail do responsável;
  * apelido da criança;
  * dados do jogo;
  * data e versão do consentimento;
  * contagem de uso diário.
* **Exportação:** a Área do responsável oferece o botão “Exportar dados” (JSON completo).
* **Exclusão:** “Apagar todos os dados” remove clube, cartas, ledger, partidas, quiz,
  auditoria e perfil do jogo. A **conta de acesso** só é removida se foi criada pelo jogo
  (`app = 'craques-fc'`). Um login de outro sistema do mesmo projeto nunca é apagado. Há testes
  dos dois casos.
* **Projeto compartilhado (situação atual):** o banco do jogo está no mesmo projeto Supabase do
  CRM da Erbe, isolado no schema `craques`, mas com o **mesmo Auth**. Consequências:
  * os e-mails dos responsáveis ficam na mesma base de usuários do CRM;
  * os gatilhos da Erbe em `auth.users` criam, para cada conta do jogo, um perfil "pendente"
    em `public.perfis` e categorias financeiras padrão. Ao apagar uma conta criada pelo jogo,
    as próprias chaves estrangeiras da Erbe (`on delete cascade`) removem esse perfil e essas
    categorias. Se alguém do CRM tiver vinculado clientes, leads ou contratos a essa conta, a
    Erbe bloqueia a exclusão (`restrict`). Nesse caso o jogo mantém o login e registra
    `lgpd_login_mantido` na auditoria;
  * dados de crianças ficam no mesmo banco de uma corretora. Para produção, recomenda-se um
    projeto Supabase dedicado ao jogo, ou pelo menos registrar essa decisão no relatório de impacto.
* No modo demonstração, nada sai do aparelho.
* **Pendente para produção:**
  * política de privacidade e termos escritos por um profissional;
  * definição do controlador e do canal de contato (encarregado/DPO);
  * prazo de retenção.
