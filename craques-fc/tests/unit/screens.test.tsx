import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ToastProvider } from '@/components/ui/Toast.tsx';
import { GameProvider, useGame } from '@/store/game-store.tsx';
import { LocalBackend } from '@/services/local-backend.ts';
import Quiz from '@/screens/Quiz.tsx';
import Market from '@/screens/Market.tsx';
import { QUIZ_QUESTIONS } from '@/domain/quiz/bank.ts';
import { IDENTITY } from './helpers.ts';

/** As telas só existem com o jogo carregado (o App mostra o splash antes). */
function WhenReady({ children }: { children: React.ReactNode }) {
  const { status } = useGame();
  return status === 'ready' ? <>{children}</> : null;
}

async function setup(path: string, element: React.ReactNode) {
  localStorage.clear();
  const backend = new LocalBackend();
  await backend.createClub({ nickname: 'Gui', identity: IDENTITY });
  render(
    <ToastProvider>
      <GameProvider backendOverride={backend}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={path} element={<WhenReady>{element}</WhenReady>} />
          </Routes>
        </MemoryRouter>
      </GameProvider>
    </ToastProvider>,
  );
  return backend;
}

beforeEach(() => localStorage.clear());

describe('tela do Quiz', () => {
  it('mostra os níveis, joga uma pergunta e mostra quanto falta para o prêmio', async () => {
    const user = userEvent.setup();
    await setup('/quiz', <Quiz />);
    expect(await screen.findByText('Quiz Escolar')).toBeInTheDocument();
    expect(screen.getByTestId('quiz-start-desafio')).toBeEnabled();
    await user.click(screen.getByTestId('quiz-start-facil'));
    const prompt = await screen.findByTestId('quiz-prompt');
    const q = QUIZ_QUESTIONS.find((x) => x.prompt === prompt.textContent)!;
    await user.click(screen.getByTestId(`quiz-option-${q.answer}`));
    expect(await screen.findByText(/Acertou!/)).toBeInTheDocument();
    expect(screen.queryByText('Você ganhou um jogador!')).not.toBeInTheDocument();
    expect(screen.getByText(/Faltam 2 acertos/)).toBeInTheDocument();
    expect(screen.getByText(q.explanation)).toBeInTheDocument();
  });
});

describe('tela do Mercado', () => {
  it('abre a contratação mostrando o saldo depois da compra e contrata', async () => {
    const user = userEvent.setup();
    await setup('/mercado', <Market />);
    await user.click(await screen.findByRole('checkbox', { name: /Posso pagar/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordenar' }), 'preco-asc');
    const buttons = await screen.findAllByRole('button', { name: /^Ver$/i });
    expect(buttons.length).toBeGreaterThan(0);
    await user.click(buttons[0]!);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Depois da compra')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Contratar' }));
    expect(await screen.findByText(/contratado|Contratou|chegou/i)).toBeInTheDocument();
  });
});
