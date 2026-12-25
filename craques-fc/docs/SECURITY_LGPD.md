# Segurança, proteção infantil e LGPD

O jogo roda **só no aparelho**: não há servidor, banco de dados, contas nem envio de dados
pela internet. Tudo fica no armazenamento local do navegador (`localStorage`).

## Proteção da criança

* No primeiro uso, um adulto declara ser o responsável e aceita o termo. A data e a versão do
  consentimento ficam registradas no aparelho (LGPD art. 14).
* A criança só informa um **apelido**. Não pedimos nome completo, foto, escola ou localização.
* **Área dos pais protegida por PIN** (4 a 6 números):
  * o PIN é guardado como hash PBKDF2 com sal aleatório, nunca em texto puro;
  * bloqueio de 5 minutos após 5 erros;
  * mudar o limite diário, liberar mais tempo, trocar o PIN e apagar os dados exigem o PIN.
* **Limite diário de uso**, opcional, com tela de “Hora do intervalo” (o quiz fica fora do limite, a
  não ser que o responsável desligue “Quiz sempre liberado”). Só um adulto, com o
  PIN, libera mais tempo.
* **Progresso em arquivo:** é criado só quando alguém toca em “Salvar progresso” e fica no aparelho (no
  iPhone, a própria tela de compartilhar pergunta onde guardar). Tem o apelido e os dados do jogo, sem o PIN.
  Trocar o progresso de um aparelho que já tem clube exige o PIN.
* **Não existe:** chat, contato com outras pessoas, perfis públicos, anúncios, compras com
  dinheiro real ou apostas.
* **Pacotes:** ganhos com atividades ou comprados com as moedas do jogo, que não podem ser
  compradas com dinheiro. As chances são públicas na tela do álbum e na confirmação da compra.
  * ⚖️ *Recomendação:* antes de divulgar o jogo, faça uma **revisão jurídica** sobre caixas de
    recompensa aleatórias para crianças no Brasil (ECA e normas recentes sobre ambientes
    digitais infantis), mesmo sem dinheiro real. Se necessário, troque o sorteio por
    recompensas fixas.

## Integridade do jogo (limitação conhecida)

Sem servidor, as regras rodam no aparelho. Alguém com as ferramentas do navegador consegue
alterar os dados salvos (moedas, cartas) e ver o gabarito do quiz.

**Mitigação:**
* o ledger de moedas é encadeado por hash e conferido a cada carregamento;
* qualquer alteração exibe um aviso vermelho.

Isso **detecta**, mas não **impede**, a alteração. Para um jogo de uso familiar, sem dinheiro
real e sem disputa entre jogadores, o risco é aceitável. O modo online com Supabase, que
validava tudo no servidor, foi retirado a pedido do dono.

**Cabeçalhos HTTP** (`netlify.toml`): CSP (`connect-src 'self'`, ou seja, o app não fala com
nenhum outro site), `X-Frame-Options: DENY`, `Referrer-Policy` e `Permissions-Policy`.

## LGPD

* **Dados guardados (só no aparelho):** apelido da criança, dados do jogo, data e versão do
  consentimento, hash do PIN e contagem de uso diário.
* **Nada é enviado** para servidores, nem para análises ou anúncios.
* **Exportação:** a área dos pais tem “Baixar meus dados” (JSON completo).
* **Exclusão:** “Apagar todos os dados” remove tudo do aparelho. Limpar os dados do site no
  navegador tem o mesmo efeito.
* **Pendente antes de divulgar para outras famílias:** política de privacidade e termos
  escritos por um profissional, e um canal de contato.
