/** Utilitários HTTP das Edge Functions: CORS, autenticação do usuário e erros "CODIGO: mensagem". */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { isGameError } from './domain/errors.ts';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '*').split(',').map((s) => s.trim());

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allow = ALLOWED_ORIGINS.includes('*') ? '*' : ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] ?? '';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });
}

/** Cliente com service_role: a chave fica SOMENTE nas variáveis da Edge Function, nunca no app. */
export function serviceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ausentes');
  // Tudo do jogo está no schema `craques` (o projeto pode ter outros sistemas em `public`).
  return createClient(url, key, { db: { schema: 'craques' }, auth: { persistSession: false, autoRefreshToken: false } }) as unknown as SupabaseClient;
}

export function serve(handler: (userId: string, body: unknown, sb: SupabaseClient) => Promise<unknown>) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
    if (req.method !== 'POST') return json(req, 405, { error: 'VALOR_INVALIDO: método não permitido' });
    try {
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
      if (!token) return json(req, 401, { error: 'NAO_AUTENTICADO: entre com a conta do responsável' });
      const sb = serviceClient();
      const { data, error } = await sb.auth.getUser(token);
      if (error || !data.user) return json(req, 401, { error: 'NAO_AUTENTICADO: sessão inválida' });
      const body = await req.json().catch(() => null);
      return json(req, 200, await handler(data.user.id, body, sb));
    } catch (e) {
      if (isGameError(e)) return json(req, 400, { error: `${e.code}: ${e.message}` });
      console.error(e);
      return json(req, 500, { error: 'ERRO_SERVIDOR: falha inesperada' });
    }
  };
}
