export interface AuthStatus {
  needsSetup: boolean;
  envManaged: boolean;
}

export interface AuthSession {
  token: string;
  email: string;
}

export interface ParticipantSummary {
  id: string;
  name: string;
  token: string | null;
  createdAt: string;
  hasRevealed: boolean;
  revealedAt: string | null;
}

export interface GameSummary {
  id: string;
  name: string;
  exchangeDate: string;
  budget: string;
  note: string;
  status: 'draft' | 'generated';
  createdAt: string;
  updatedAt: string;
  generatedAt: string | null;
  participantCount: number;
  revealedCount: number;
  participants: ParticipantSummary[];
}

export interface RevealPreview {
  eventName: string;
  exchangeDate: string;
  budget: string;
  note: string;
  participantName: string;
  hasRevealed: boolean;
  revealedAt: string | null;
}

export interface RevealResult extends RevealPreview {
  recipientName: string;
}
