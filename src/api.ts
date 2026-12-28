import type {
  AuthSession,
  AuthStatus,
  GameSummary,
  RevealPreview,
  RevealResult,
} from './types';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : 'Something went wrong. Please try again.';
    const error = new Error(message) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }

  return data as T;
}

export const api = {
  getAuthStatus(): Promise<AuthStatus> {
    return request<AuthStatus>('/api/auth/status');
  },

  setupAdmin(email: string, password: string): Promise<AuthSession> {
    return request<AuthSession>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  loginAdmin(email: string, password: string): Promise<AuthSession> {
    return request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getMe(token: string): Promise<{ email: string }> {
    return request<{ email: string }>('/api/auth/me', {}, token);
  },

  listGames(token: string): Promise<{ games: GameSummary[] }> {
    return request<{ games: GameSummary[] }>('/api/admin/games', {}, token);
  },

  createGame(
    token: string,
    payload: { name: string; exchangeDate: string; budget: string; note: string }
  ): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      '/api/admin/games',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateGame(
    token: string,
    gameId: string,
    payload: { name?: string; exchangeDate?: string; budget?: string; note?: string }
  ): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      `/api/admin/games/${encodeURIComponent(gameId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  deleteGame(token: string, gameId: string): Promise<{ deleted: boolean }> {
    return request<{ deleted: boolean }>(
      `/api/admin/games/${encodeURIComponent(gameId)}`,
      { method: 'DELETE' },
      token
    );
  },

  addParticipant(
    token: string,
    gameId: string,
    name: string
  ): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      `/api/admin/games/${encodeURIComponent(gameId)}/participants`,
      {
        method: 'POST',
        body: JSON.stringify({ name }),
      },
      token
    );
  },

  updateParticipant(
    token: string,
    gameId: string,
    participantId: string,
    name: string
  ): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      `/api/admin/games/${encodeURIComponent(gameId)}/participants/${encodeURIComponent(participantId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      },
      token
    );
  },

  deleteParticipant(
    token: string,
    gameId: string,
    participantId: string
  ): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      `/api/admin/games/${encodeURIComponent(gameId)}/participants/${encodeURIComponent(participantId)}`,
      { method: 'DELETE' },
      token
    );
  },

  generateAssignments(token: string, gameId: string): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      `/api/admin/games/${encodeURIComponent(gameId)}/generate`,
      { method: 'POST' },
      token
    );
  },

  resetGame(token: string, gameId: string): Promise<{ game: GameSummary }> {
    return request<{ game: GameSummary }>(
      `/api/admin/games/${encodeURIComponent(gameId)}/reset`,
      { method: 'POST' },
      token
    );
  },

  getRevealPreview(participantToken: string): Promise<RevealPreview> {
    return request<RevealPreview>(
      `/api/reveal/${encodeURIComponent(participantToken)}`
    );
  },

  openReveal(participantToken: string): Promise<RevealResult> {
    return request<RevealResult>(
      `/api/reveal/${encodeURIComponent(participantToken)}/open`,
      { method: 'POST' }
    );
  },
};
