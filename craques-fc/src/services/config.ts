/** Configuração pública do frontend. Somente chaves PÚBLICAS (anon/publishable). */
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isCloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Versão do termo de consentimento do responsável (LGPD art. 14). */
export const CONSENT_VERSION = '2026-12-v1';
