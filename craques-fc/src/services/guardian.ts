/**
 * Controles do responsável: PIN da área administrativa, consentimento e limite diário de uso.
 * - Local: PIN guardado como hash PBKDF2 (WebCrypto) com sal aleatório — nunca em texto puro.
 * - Online: PIN com hash bcrypt (pgcrypto) no Postgres; tentativas limitadas no servidor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { missionDay } from '@/domain/progression.ts';
import { gameErrorFromMessage } from '@/domain/errors.ts';
import { readJson, writeJson } from './storage.ts';

export interface GuardianSettings {
  hasPin: boolean;
  consentAt: string | null;
  consentVersion: string | null;
  /** 0 = sem limite */
  dailyLimitMinutes: number;
  usedTodaySeconds: number;
  /** minutos extras liberados hoje pelo responsável */
  extraTodayMinutes: number;
}

export interface GuardianService {
  get(): Promise<GuardianSettings>;
  setup(input: { pin: string; consentVersion: string; dailyLimitMinutes: number }): Promise<void>;
  verifyPin(pin: string): Promise<boolean>;
  changePin(oldPin: string, newPin: string): Promise<boolean>;
  /** exigem o PIN; devolvem false se o PIN estiver errado (o erro conta para o bloqueio) */
  setDailyLimit(pin: string, minutes: number): Promise<boolean>;
  extendToday(pin: string, minutes: number): Promise<boolean>;
  addUsage(seconds: number): Promise<GuardianSettings>;
}

export const PIN_REGEX = /^\d{4,6}$/;
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

interface LocalGuardianData {
  pinHash: string | null;
  pinSalt: string | null;
  consentAt: string | null;
  consentVersion: string | null;
  dailyLimitMinutes: number;
  usage: { day: string; seconds: number; extraMinutes: number };
  failed: { count: number; lockedUntil: number };
}

const KEY = 'guardian';

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPin(pin: string, saltHex: string): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' }, key, 256);
  return toHex(bits);
}

function randomSaltHex(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return toHex(b.buffer);
}

function assertPin(pin: string) {
  if (!PIN_REGEX.test(pin)) throw new Error('O PIN precisa ter de 4 a 6 números.');
}

function assertLimit(minutes: number) {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 600) throw new Error('Limite inválido.');
}

export class LocalGuardian implements GuardianService {
  private readonly clock: () => Date;
  constructor(clock: () => Date = () => new Date()) {
    this.clock = clock;
  }

  private read(): LocalGuardianData {
    const d = readJson<LocalGuardianData>(KEY);
    const today = missionDay(this.clock());
    const base: LocalGuardianData = d ?? {
      pinHash: null,
      pinSalt: null,
      consentAt: null,
      consentVersion: null,
      dailyLimitMinutes: 0,
      usage: { day: today, seconds: 0, extraMinutes: 0 },
      failed: { count: 0, lockedUntil: 0 },
    };
    if (base.usage.day !== today) base.usage = { day: today, seconds: 0, extraMinutes: 0 };
    return base;
  }

  private write(d: LocalGuardianData) {
    writeJson(KEY, d);
  }

  private view(d: LocalGuardianData): GuardianSettings {
    return {
      hasPin: !!d.pinHash,
      consentAt: d.consentAt,
      consentVersion: d.consentVersion,
      dailyLimitMinutes: d.dailyLimitMinutes,
      usedTodaySeconds: d.usage.seconds,
      extraTodayMinutes: d.usage.extraMinutes,
    };
  }

  async get() {
    return this.view(this.read());
  }

  async setup(input: { pin: string; consentVersion: string; dailyLimitMinutes: number }) {
    assertPin(input.pin);
    assertLimit(input.dailyLimitMinutes);
    const d = this.read();
    const salt = randomSaltHex();
    d.pinSalt = salt;
    d.pinHash = await hashPin(input.pin, salt);
    d.consentAt = this.clock().toISOString();
    d.consentVersion = input.consentVersion;
    d.dailyLimitMinutes = input.dailyLimitMinutes;
    this.write(d);
  }

  async verifyPin(pin: string) {
    const d = this.read();
    const now = this.clock().getTime();
    if (d.failed.lockedUntil > now) throw new Error('Muitas tentativas. Aguarde 5 minutos.');
    if (!d.pinHash || !d.pinSalt || !PIN_REGEX.test(pin)) return false;
    const ok = (await hashPin(pin, d.pinSalt)) === d.pinHash;
    d.failed = ok ? { count: 0, lockedUntil: 0 } : { count: d.failed.count + 1, lockedUntil: d.failed.count + 1 >= MAX_ATTEMPTS ? now + LOCK_MS : 0 };
    if (d.failed.lockedUntil) d.failed.count = 0;
    this.write(d);
    return ok;
  }

  async changePin(oldPin: string, newPin: string) {
    assertPin(newPin);
    if (!(await this.verifyPin(oldPin))) return false;
    const d = this.read();
    const salt = randomSaltHex();
    d.pinSalt = salt;
    d.pinHash = await hashPin(newPin, salt);
    this.write(d);
    return true;
  }

  async setDailyLimit(pin: string, minutes: number) {
    assertLimit(minutes);
    if (!(await this.verifyPin(pin))) return false;
    const d = this.read();
    d.dailyLimitMinutes = minutes;
    this.write(d);
    return true;
  }

  async extendToday(pin: string, minutes: number) {
    assertLimit(minutes);
    if (!(await this.verifyPin(pin))) return false;
    const d = this.read();
    d.usage.extraMinutes = Math.min(600, d.usage.extraMinutes + minutes);
    this.write(d);
    return true;
  }

  async addUsage(seconds: number) {
    const d = this.read();
    d.usage.seconds += Math.max(0, Math.min(120, Math.round(seconds)));
    this.write(d);
    return this.view(d);
  }
}

export class CloudGuardian implements GuardianService {
  private readonly sb: SupabaseClient;
  constructor(sb: SupabaseClient) {
    this.sb = sb;
  }
  private async rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await this.sb.rpc(fn, args);
    if (error) {
      const ge = gameErrorFromMessage(error.message);
      throw new Error(ge.code === 'ERRO_SERVIDOR' ? error.message : ge.message);
    }
    return data as T;
  }
  get() {
    return this.rpc<GuardianSettings>('guardian_get_settings');
  }
  async setup(input: { pin: string; consentVersion: string; dailyLimitMinutes: number }) {
    assertPin(input.pin);
    await this.rpc('guardian_setup', { p_pin: input.pin, p_consent_version: input.consentVersion, p_daily_limit: input.dailyLimitMinutes });
  }
  verifyPin(pin: string) {
    return this.rpc<boolean>('guardian_verify_pin', { p_pin: pin });
  }
  changePin(oldPin: string, newPin: string) {
    assertPin(newPin);
    return this.rpc<boolean>('guardian_change_pin', { p_old_pin: oldPin, p_new_pin: newPin });
  }
  async setDailyLimit(pin: string, minutes: number) {
    return (await this.rpc<GuardianSettings | null>('guardian_set_limit', { p_pin: pin, p_minutes: minutes })) !== null;
  }
  async extendToday(pin: string, minutes: number) {
    return (await this.rpc<GuardianSettings | null>('guardian_extend_today', { p_pin: pin, p_minutes: minutes })) !== null;
  }
  addUsage(seconds: number) {
    return this.rpc<GuardianSettings>('guardian_add_usage', { p_seconds: Math.round(seconds) });
  }
}

/** Minutos restantes hoje (Infinity = sem limite). */
export function minutesLeft(s: GuardianSettings): number {
  if (!s.dailyLimitMinutes) return Infinity;
  return s.dailyLimitMinutes + s.extraTodayMinutes - s.usedTodaySeconds / 60;
}
