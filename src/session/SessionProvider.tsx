import { parse } from 'expo-linking';
import { router } from 'expo-router';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import type { AccountForm, User } from '@/lib/account';
import { api, ApiError } from '@/lib/api';
import type { ApiOptions } from '@/lib/api';
import { hasServer } from '@/lib/server';
import { dropAllReminders } from '@/reminders/phone';

import { openGoogle } from './google';
import { takeVisit } from './googleVisit';
import { load, save } from './storage';

const KEY = 'fareway.session';
/** Kept while the person is at Google. It proves that this app started the visit. */
const GOOGLE_KEY = 'fareway.google';

interface Session {
  token: string;
  user: User;
}

interface SessionContext {
  isLoading: boolean;
  user: User | null;
  signIn: (form: Omit<AccountForm, 'name'>) => Promise<void>;
  signUp: (form: AccountForm) => Promise<void>;
  /** Signs in with the code from the email and a new password. */
  resetPassword: (form: { email: string; code: string; password: string }) => Promise<void>;
  /** Opens Google. The /google screen does the rest when the person comes back. */
  startGoogle: () => Promise<void>;
  finishGoogle: (code: string) => Promise<void>;
  signOut: () => void;
  deleteAccount: () => Promise<void>;
  /** Sends a request as the signed-in person. Signs out if the session has ended. */
  request: <T>(path: string, options?: ApiOptions) => Promise<T>;
}

const Context = createContext<SessionContext | null>(null);

export function useSession(): SessionContext {
  const value = use(Context);
  if (!value) throw new Error('useSession needs a <SessionProvider> above it');
  return value;
}

/** The first page. Without an account that is the sign-in page. */
export function useHome(): '/' | '/sign-in' {
  const { user } = useSession();
  return user || !hasServer ? '/' : '/sign-in';
}

function readSession(text: string | null): Session | null {
  try {
    const session = JSON.parse(text ?? 'null') as Partial<Session> | null;
    return session?.token && session.user ? (session as Session) : null;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const googleVisit = useRef<{ code: string; done: Promise<void> } | null>(null);
  const token = session?.token;

  const change = useCallback((next: Session | null) => {
    setSession(next);
    save(KEY, next && JSON.stringify(next)).catch(() => {
      // Without storage the person signs in again next time.
    });
  }, []);

  useEffect(() => {
    load(KEY)
      .catch(() => null)
      .then((text) => {
        const saved = readSession(text);
        setSession(saved);
        setIsLoading(false);
        if (!saved) return;
        // Open the app at once and check the session behind it. Offline is not a reason to leave.
        api('/api/auth/me', { token: saved.token }).catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 401) change(null);
        });
      });
  }, [change]);

  /** The next person on this phone gets no reminders of someone else's trips. */
  const leave = useCallback(() => {
    change(null);
    dropAllReminders().catch(() => {});
  }, [change]);

  const request = useCallback<SessionContext['request']>(
    async (path, options) => {
      try {
        return await api(path, { ...options, token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) change(null);
        throw error;
      }
    },
    [token, change],
  );

  const startGoogle = useCallback(async () => {
    const { url, secret } = await takeVisit();
    await save(GOOGLE_KEY, secret);
    const cameBackTo = await openGoogle(url);
    if (cameBackTo === null) return;
    const { code, error } = parse(cameBackTo).queryParams ?? {};
    router.replace({ pathname: '/google', params: code ? { code } : { error } });
  }, []);

  const finishGoogle = useCallback(
    (code: string) => {
      // Android opens the /google screen by itself as well, and a code only works once.
      if (googleVisit.current?.code !== code) {
        const finish = async () => {
          const secret = await load(GOOGLE_KEY);
          await save(GOOGLE_KEY, null);
          change(await api<Session>('/api/auth/google/finish', { body: { code, secret } }));
        };
        googleVisit.current = { code, done: finish() };
      }
      return googleVisit.current.done;
    },
    [change],
  );

  const value = useMemo<SessionContext>(
    () => ({
      isLoading,
      user: session?.user ?? null,
      signIn: async (form) => change(await api<Session>('/api/auth/sign-in', { body: form })),
      signUp: async (form) => change(await api<Session>('/api/auth/sign-up', { body: form })),
      resetPassword: async (form) => change(await api<Session>('/api/auth/reset', { body: form })),
      startGoogle,
      finishGoogle,
      signOut: () => {
        // Leave at once, also when the server can't be reached.
        api('/api/auth/sign-out', { method: 'POST', token: session?.token }).catch(() => {});
        leave();
      },
      deleteAccount: async () => {
        await request('/api/auth/me', { method: 'DELETE' });
        leave();
      },
      request,
    }),
    [isLoading, session, change, leave, request, startGoogle, finishGoogle],
  );

  return <Context value={value}>{children}</Context>;
}
