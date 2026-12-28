import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Check,
  Copy,
  Gift,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api';
import { ConfirmModal } from '../components/ConfirmModal';
import type { GameSummary, ParticipantSummary } from '../types';

interface AdminDashboardPageProps {
  token: string;
  adminEmail: string;
  onSessionExpired: () => void;
}

export function AdminDashboardPage({
  token,
  adminEmail,
  onSessionExpired,
}: AdminDashboardPageProps) {
  const [games, setGames] = useState<GameSummary[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  // Create game modal state
  const [showNewGame, setShowNewGame] = useState(false);
  const [newGameName, setNewGameName] = useState('');
  const [newGameDate, setNewGameDate] = useState('');
  const [newGameBudget, setNewGameBudget] = useState('');
  const [newGameNote, setNewGameNote] = useState('');
  const [creatingGame, setCreatingGame] = useState(false);

  // Edit event details state
  const [editingEvent, setEditingEvent] = useState(false);
  const [editEventName, setEditEventName] = useState('');
  const [editEventDate, setEditEventDate] = useState('');
  const [editEventBudget, setEditEventBudget] = useState('');
  const [editEventNote, setEditEventNote] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);

  // Add/Edit participant state
  const [participantInput, setParticipantInput] = useState('');
  const [addingParticipant, setAddingParticipant] = useState(false);
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);
  const [editingParticipantName, setEditingParticipantName] = useState('');

  // Share & copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Confirmation dialogs
  const [confirmAction, setConfirmAction] = useState<
    | { type: 'reset'; game: GameSummary }
    | { type: 'delete'; game: GameSummary }
    | { type: 'generate'; game: GameSummary }
    | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const handleApiError = useCallback(
    (err: unknown) => {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        onSessionExpired();
        return;
      }
      setFeedback({
        kind: 'error',
        text: e instanceof Error ? e.message : 'Something went wrong. Please try again.',
      });
    },
    [onSessionExpired]
  );

  const fetchGames = useCallback(async () => {
    try {
      const res = await api.listGames(token);
      setGames(res.games);
      setSelectedGameId((current) => {
        if (current && res.games.some((g) => g.id === current)) return current;
        return res.games[0]?.id ?? null;
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [token, handleApiError]);

  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const selectedGame = games.find((g) => g.id === selectedGameId) ?? null;

  function upsertGame(updated: GameSummary) {
    setGames((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
  }

  function buildRevealUrl(participantToken: string): string {
    return `${window.location.origin}/reveal/${encodeURIComponent(participantToken)}`;
  }

  function buildWhatsAppUrl(game: GameSummary, participant: ParticipantSummary): string {
    const link = buildRevealUrl(participant.token ?? '');
    const message = [
      `Hi ${participant.name}!`,
      `You're invited to ${game.name} Secret Santa.`,
      `Open your private link to unwrap the name of the person you're gifting:`,
      link,
      `(Keep it a secret!)`,
    ].join('\n');
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }

  async function handleCopyLink(participant: ParticipantSummary) {
    if (!participant.token) return;
    const url = buildRevealUrl(participant.token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(participant.id);
      setFeedback({ kind: 'success', text: `Copied private link for ${participant.name}.` });
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === participant.id ? null : cur));
      }, 2200);
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Clipboard access was blocked. Please tap and copy the link manually.',
      });
    }
  }

  async function handleCreateGame(e: FormEvent) {
    e.preventDefault();
    const trimmed = newGameName.trim();
    if (!trimmed) {
      setFeedback({ kind: 'error', text: 'Please enter a name for your Secret Santa event.' });
      return;
    }
    setCreatingGame(true);
    try {
      const res = await api.createGame(token, {
        name: trimmed,
        exchangeDate: newGameDate.trim(),
        budget: newGameBudget.trim(),
        note: newGameNote.trim(),
      });
      setGames((prev) => [res.game, ...prev]);
      setSelectedGameId(res.game.id);
      setShowNewGame(false);
      setNewGameName('');
      setNewGameDate('');
      setNewGameBudget('');
      setNewGameNote('');
      setFeedback({ kind: 'success', text: `Created "${res.game.name}".` });
    } catch (err) {
      handleApiError(err);
    } finally {
      setCreatingGame(false);
    }
  }

  function startEditingEvent(game: GameSummary) {
    setEditEventName(game.name);
    setEditEventDate(game.exchangeDate);
    setEditEventBudget(game.budget);
    setEditEventNote(game.note);
    setEditingEvent(true);
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    if (!selectedGame) return;
    const trimmedName = editEventName.trim();
    if (!trimmedName) {
      setFeedback({ kind: 'error', text: 'Event name cannot be empty.' });
      return;
    }
    setSavingEvent(true);
    try {
      const res = await api.updateGame(token, selectedGame.id, {
        name: trimmedName,
        exchangeDate: editEventDate.trim(),
        budget: editEventBudget.trim(),
        note: editEventNote.trim(),
      });
      upsertGame(res.game);
      setEditingEvent(false);
      setFeedback({ kind: 'success', text: 'Event details updated.' });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleAddParticipant(e: FormEvent) {
    e.preventDefault();
    if (!selectedGame) return;
    const trimmed = participantInput.trim();
    if (!trimmed) return;
    setAddingParticipant(true);
    try {
      const res = await api.addParticipant(token, selectedGame.id, trimmed);
      upsertGame(res.game);
      setParticipantInput('');
      setFeedback({ kind: 'success', text: `Added ${trimmed} to the gift exchange.` });
    } catch (err) {
      handleApiError(err);
    } finally {
      setAddingParticipant(false);
    }
  }

  async function handleSaveParticipantEdit(participantId: string) {
    if (!selectedGame) return;
    const trimmed = editingParticipantName.trim();
    if (!trimmed) {
      setFeedback({ kind: 'error', text: 'Participant name cannot be empty.' });
      return;
    }
    try {
      const res = await api.updateParticipant(token, selectedGame.id, participantId, trimmed);
      upsertGame(res.game);
      setEditingParticipantId(null);
      setEditingParticipantName('');
      setFeedback({ kind: 'success', text: 'Participant name updated.' });
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleDeleteParticipant(participant: ParticipantSummary) {
    if (!selectedGame) return;
    try {
      const res = await api.deleteParticipant(token, selectedGame.id, participant.id);
      upsertGame(res.game);
      setFeedback({ kind: 'success', text: `Removed ${participant.name}.` });
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === 'generate') {
        const res = await api.generateAssignments(token, confirmAction.game.id);
        upsertGame(res.game);
        setFeedback({
          kind: 'success',
          text: 'Secret Santa assignments generated! Every guest now has a unique private link.',
        });
      } else if (confirmAction.type === 'reset') {
        const res = await api.resetGame(token, confirmAction.game.id);
        upsertGame(res.game);
        setFeedback({
          kind: 'success',
          text: 'Game reset. Previous links are now disabled and you can edit participants again.',
        });
      } else if (confirmAction.type === 'delete') {
        await api.deleteGame(token, confirmAction.game.id);
        setGames((prev) => {
          const next = prev.filter((g) => g.id !== confirmAction.game.id);
          setSelectedGameId(next[0]?.id ?? null);
          return next;
        });
        setFeedback({
          kind: 'success',
          text: `Deleted "${confirmAction.game.name}".`,
        });
      }
      setConfirmAction(null);
    } catch (err) {
      handleApiError(err);
      setConfirmAction(null);
    } finally {
      setConfirmBusy(false);
    }
  }

  return (
    <main className="relative z-10 mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-plum-soft">Signed in as {adminEmail}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-plum sm:text-4xl">
            Who&apos;s My Santa?
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowNewGame(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blush-deep px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blush-hover cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New game</span>
        </button>
      </div>

      {/* Transient Feedback */}
      {feedback && (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`mt-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
            feedback.kind === 'error'
              ? 'border-[#efc6cf] bg-[#fdf1f4] text-[#8e2943]'
              : 'border-[#c8e7d9] bg-[#eef9f4] text-[#225c45]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="h-48 animate-pulse rounded-3xl bg-white/70 border border-line lg:col-span-4" />
          <div className="h-80 animate-pulse rounded-3xl bg-white/70 border border-line lg:col-span-8" />
        </div>
      ) : games.length === 0 ? (
        <section className="soft-card mt-8 flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blush/70 text-blush-deep">
            <Gift className="h-8 w-8" aria-hidden="true" />
          </div>
          <h2 className="mt-5 font-display text-2xl font-semibold text-plum">
            Create your first Secret Santa game
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-plum-soft">
            Pick an event name, add everyone joining the exchange, and generate private gift-reveal
            links to share on WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => setShowNewGame(true)}
            className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blush-deep px-6 py-2.5 text-sm font-semibold text-white hover:bg-blush-hover transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Secret Santa event</span>
          </button>
        </section>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Games Sidebar */}
          <aside className="lg:col-span-4">
            <div className="soft-surface rounded-3xl p-4 sm:p-5">
              <div className="flex items-center justify-between px-2 pb-3">
                <h2 className="text-sm font-semibold text-plum">Your games</h2>
                <span className="text-xs text-plum-soft tabular-nums">{games.length} total</span>
              </div>

              <div className="space-y-2">
                {games.map((game) => {
                  const active = game.id === selectedGame?.id;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => {
                        setSelectedGameId(game.id);
                        setEditingEvent(false);
                        setEditingParticipantId(null);
                      }}
                      className={`w-full rounded-2xl px-4 py-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-blush/70 text-plum'
                          : 'bg-transparent text-plum hover:bg-cream'
                      }`}
                    >
                      <p className="truncate font-display text-base font-semibold text-plum">
                        {game.name}
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-plum-soft tabular-nums">
                        <span>{game.participantCount} guests</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            game.status === 'generated' ? 'text-mint-ink font-medium' : ''
                          }
                        >
                          {game.status === 'generated' ? 'Assignments generated' : 'Not started'}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Active Game Workspace */}
          {selectedGame && (
            <section className="space-y-6 lg:col-span-8">
              {/* Event Summary & Controls */}
              <div className="soft-card rounded-3xl p-6 sm:p-7">
                {editingEvent ? (
                  <form onSubmit={handleSaveEvent} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-xl font-semibold text-plum">
                        Edit event details
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingEvent(false)}
                        className="text-sm text-plum-soft hover:text-plum cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="edit-event-name"
                          className="block text-xs font-medium text-plum-soft mb-1"
                        >
                          Event name
                        </label>
                        <input
                          id="edit-event-name"
                          type="text"
                          required
                          maxLength={80}
                          value={editEventName}
                          onChange={(e) => setEditEventName(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-line bg-cream/60 px-3.5 text-sm text-plum focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="edit-event-date"
                          className="block text-xs font-medium text-plum-soft mb-1"
                        >
                          Exchange date (optional)
                        </label>
                        <input
                          id="edit-event-date"
                          type="text"
                          maxLength={40}
                          value={editEventDate}
                          onChange={(e) => setEditEventDate(e.target.value)}
                          placeholder="e.g. Dec 24, 7 PM"
                          className="min-h-[44px] w-full rounded-xl border border-line bg-cream/60 px-3.5 text-sm text-plum focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="edit-event-budget"
                          className="block text-xs font-medium text-plum-soft mb-1"
                        >
                          Suggested budget (optional)
                        </label>
                        <input
                          id="edit-event-budget"
                          type="text"
                          maxLength={40}
                          value={editEventBudget}
                          onChange={(e) => setEditEventBudget(e.target.value)}
                          placeholder="e.g. $25 limit"
                          className="min-h-[44px] w-full rounded-xl border border-line bg-cream/60 px-3.5 text-sm text-plum focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="edit-event-note"
                          className="block text-xs font-medium text-plum-soft mb-1"
                        >
                          Message for participants (optional)
                        </label>
                        <input
                          id="edit-event-note"
                          type="text"
                          maxLength={220}
                          value={editEventNote}
                          onChange={(e) => setEditEventNote(e.target.value)}
                          placeholder="Bring wrapped gifts with a tag!"
                          className="min-h-[44px] w-full rounded-xl border border-line bg-cream/60 px-3.5 text-sm text-plum focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={savingEvent}
                        className="min-h-[42px] rounded-xl bg-blush-deep px-5 py-2 text-sm font-semibold text-white hover:bg-blush-hover transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {savingEvent ? 'Saving...' : 'Save details'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-plum-soft">
                          <span
                            className={
                              selectedGame.status === 'generated'
                                ? 'text-mint-ink'
                                : 'text-lavender-ink'
                            }
                          >
                            {selectedGame.status === 'generated'
                              ? 'Assignments generated'
                              : 'Not started'}
                          </span>
                          <span className="mx-2" aria-hidden="true">
                            ·
                          </span>
                          <span className="tabular-nums">
                            {selectedGame.participantCount}{' '}
                            {selectedGame.participantCount === 1 ? 'participant' : 'participants'}
                          </span>
                          {selectedGame.status === 'generated' && (
                            <>
                              <span className="mx-2" aria-hidden="true">
                                ·
                              </span>
                              <span className="tabular-nums">
                                {selectedGame.revealedCount} of {selectedGame.participantCount}{' '}
                                revealed
                              </span>
                            </>
                          )}
                        </p>
                        <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-plum sm:text-3xl break-words">
                          {selectedGame.name}
                        </h2>
                        {(selectedGame.exchangeDate || selectedGame.budget) && (
                          <p className="mt-2 text-sm text-plum-soft">
                            {selectedGame.exchangeDate && <span>{selectedGame.exchangeDate}</span>}
                            {selectedGame.exchangeDate && selectedGame.budget && (
                              <span className="mx-2" aria-hidden="true">
                                ·
                              </span>
                            )}
                            {selectedGame.budget && <span>{selectedGame.budget}</span>}
                          </p>
                        )}
                        {selectedGame.note && (
                          <p className="mt-2 text-sm leading-relaxed text-plum-soft">
                            {selectedGame.note}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditingEvent(selectedGame)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 py-2 text-xs font-medium text-plum hover:bg-lavender/50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {selectedGame.status === 'generated' && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'reset', game: selectedGame })}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 py-2 text-xs font-medium text-plum hover:bg-butter transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reset</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: 'delete', game: selectedGame })}
                          aria-label={`Delete ${selectedGame.name}`}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-line bg-cream text-[#9e334d] hover:bg-[#fdf1f4] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Generate CTA when draft */}
                    {selectedGame.status === 'draft' && (
                      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-lavender/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-plum">
                          {selectedGame.participantCount < 3
                            ? `Add ${3 - selectedGame.participantCount} more ${
                                3 - selectedGame.participantCount === 1 ? 'person' : 'people'
                              } to unlock the Secret Santa draw.`
                            : 'Everyone is ready! Draw random secret names and create private share links.'}
                        </p>
                        <button
                          type="button"
                          disabled={selectedGame.participantCount < 3}
                          onClick={() =>
                            setConfirmAction({ type: 'generate', game: selectedGame })
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blush-deep px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blush-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                        >
                          <Gift className="h-4 w-4" aria-hidden="true" />
                          <span>Generate Secret Santa</span>
                        </button>
                      </div>
                    )}

                    {/* Locked reminder when generated */}
                    {selectedGame.status === 'generated' && (
                      <div className="mt-6 rounded-2xl bg-mint/45 px-4 py-3 text-sm text-mint-ink">
                        Matches are locked and stay hidden from this dashboard so nobody gets
                        spoiled. Share each friend&apos;s unique link below.
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Participant List & Share Links */}
              <div className="soft-card rounded-3xl p-6 sm:p-7">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="font-display text-xl font-semibold text-plum">Participants</h3>
                  <span className="text-xs text-plum-soft tabular-nums">
                    {selectedGame.status === 'generated'
                      ? `${selectedGame.revealedCount} / ${selectedGame.participantCount} opened their gift`
                      : `${selectedGame.participantCount} added (min 3 to start)`}
                  </span>
                </div>

                {/* Add Participant Form (Draft only) */}
                {selectedGame.status === 'draft' && (
                  <form
                    onSubmit={handleAddParticipant}
                    className="mt-5 flex flex-col gap-2.5 sm:flex-row"
                  >
                    <label htmlFor="participant-name-input" className="sr-only">
                      Participant name
                    </label>
                    <input
                      id="participant-name-input"
                      type="text"
                      maxLength={60}
                      value={participantInput}
                      onChange={(e) => setParticipantInput(e.target.value)}
                      placeholder="Enter a participant's name (e.g. Maya)"
                      className="min-h-[46px] flex-1 rounded-xl border border-line bg-cream/60 px-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                    />
                    <button
                      type="submit"
                      disabled={addingParticipant || !participantInput.trim()}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-plum px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-plum/90 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      <span>{addingParticipant ? 'Adding...' : 'Add person'}</span>
                    </button>
                  </form>
                )}

                {/* Participant Rows */}
                {selectedGame.participants.length === 0 ? (
                  <div className="mt-6 rounded-2xl border border-dashed border-line bg-cream/50 px-5 py-10 text-center">
                    <p className="text-sm font-medium text-plum">No participants yet</p>
                    <p className="mt-1 text-xs text-plum-soft">
                      Add at least 3 friends above to start your Secret Santa exchange.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-5 divide-y divide-line">
                    {selectedGame.participants.map((participant, idx) => {
                      const isEditing = editingParticipantId === participant.id;
                      const avatarTints = [
                        'bg-blush text-blush-deep',
                        'bg-baby-blue text-baby-blue-ink',
                        'bg-lavender text-lavender-ink',
                        'bg-mint text-mint-ink',
                        'bg-butter text-butter-ink',
                      ];
                      const tint = avatarTints[idx % avatarTints.length];

                      return (
                        <li
                          key={participant.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3.5">
                            <span
                              aria-hidden="true"
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold ${tint}`}
                            >
                              {participant.name.charAt(0).toUpperCase()}
                            </span>

                            {isEditing ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  handleSaveParticipantEdit(participant.id);
                                }}
                                className="flex flex-1 items-center gap-2"
                              >
                                <input
                                  type="text"
                                  maxLength={60}
                                  autoFocus
                                  value={editingParticipantName}
                                  onChange={(e) => setEditingParticipantName(e.target.value)}
                                  className="min-h-[40px] flex-1 rounded-lg border border-blush-deep bg-white px-3 text-sm text-plum focus:outline-none focus:ring-2 focus:ring-blush"
                                />
                                <button
                                  type="submit"
                                  className="min-h-[40px] rounded-lg bg-blush-deep px-3 text-xs font-semibold text-white hover:bg-blush-hover cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingParticipantId(null)}
                                  className="min-h-[40px] rounded-lg px-2 text-xs text-plum-soft hover:text-plum cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </form>
                            ) : (
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-plum">
                                  {participant.name}
                                </p>
                                {selectedGame.status === 'generated' ? (
                                  <p className="mt-0.5 text-xs text-plum-soft">
                                    {participant.hasRevealed
                                      ? 'Opened their Secret Santa link'
                                      : 'Waiting to open their link'}
                                  </p>
                                ) : (
                                  <p className="mt-0.5 text-xs text-plum-soft">
                                    Ready for the draw
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex shrink-0 items-center gap-2 sm:pl-3">
                              {selectedGame.status === 'generated' && participant.token ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyLink(participant)}
                                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 py-2 text-xs font-semibold text-plum hover:bg-lavender/50 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    {copiedId === participant.id ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-mint-ink" aria-hidden="true" />
                                        <span className="text-mint-ink">Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Copy link</span>
                                      </>
                                    )}
                                  </button>
                                  <a
                                    href={buildWhatsAppUrl(selectedGame, participant)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-mint px-3.5 py-2 text-xs font-semibold text-mint-ink hover:bg-[#d4efe3] transition-colors whitespace-nowrap"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>WhatsApp</span>
                                  </a>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingParticipantId(participant.id);
                                      setEditingParticipantName(participant.name);
                                    }}
                                    aria-label={`Edit ${participant.name}`}
                                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-plum-soft hover:bg-lavender/50 hover:text-plum transition-colors cursor-pointer"
                                  >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteParticipant(participant)}
                                    aria-label={`Remove ${participant.name}`}
                                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#9e334d] hover:bg-[#fdf1f4] transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* New Game Modal */}
      {showNewGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-plum/25 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-game-title"
          onClick={() => !creatingGame && setShowNewGame(false)}
        >
          <div
            className="soft-card animate-modal-in w-full max-w-lg rounded-3xl p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="new-game-title"
                  className="font-display text-2xl font-semibold text-plum"
                >
                  New Secret Santa event
                </h2>
                <p className="mt-1 text-sm text-plum-soft">
                  You can add participants right after creating the game.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => !creatingGame && setShowNewGame(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-plum-soft hover:bg-cream hover:text-plum cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGame} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="new-game-name"
                  className="block text-sm font-medium text-plum mb-1.5"
                >
                  Event name
                </label>
                <input
                  id="new-game-name"
                  type="text"
                  required
                  maxLength={80}
                  autoFocus
                  value={newGameName}
                  onChange={(e) => setNewGameName(e.target.value)}
                  placeholder="e.g. Cozy Friends Christmas 2026"
                  className="min-h-[46px] w-full rounded-xl border border-line bg-cream/60 px-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-game-date"
                    className="block text-sm font-medium text-plum mb-1.5"
                  >
                    Exchange date
                  </label>
                  <input
                    id="new-game-date"
                    type="text"
                    maxLength={40}
                    value={newGameDate}
                    onChange={(e) => setNewGameDate(e.target.value)}
                    placeholder="Optional (Dec 24)"
                    className="min-h-[46px] w-full rounded-xl border border-line bg-cream/60 px-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-game-budget"
                    className="block text-sm font-medium text-plum mb-1.5"
                  >
                    Gift budget
                  </label>
                  <input
                    id="new-game-budget"
                    type="text"
                    maxLength={40}
                    value={newGameBudget}
                    onChange={(e) => setNewGameBudget(e.target.value)}
                    placeholder="Optional ($25)"
                    className="min-h-[46px] w-full rounded-xl border border-line bg-cream/60 px-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-game-note"
                  className="block text-sm font-medium text-plum mb-1.5"
                >
                  Short note for guests
                </label>
                <textarea
                  id="new-game-note"
                  rows={2}
                  maxLength={220}
                  value={newGameNote}
                  onChange={(e) => setNewGameNote(e.target.value)}
                  placeholder="Optional details like where you'll meet or gift wrapping rules."
                  className="w-full rounded-xl border border-line bg-cream/60 px-4 py-2.5 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush resize-none"
                />
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={creatingGame}
                  onClick={() => setShowNewGame(false)}
                  className="min-h-[44px] rounded-xl border border-line bg-cream px-5 py-2.5 text-sm font-medium text-plum hover:bg-lavender/50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingGame || !newGameName.trim()}
                  className="min-h-[44px] rounded-xl bg-blush-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-blush-hover cursor-pointer disabled:opacity-60"
                >
                  {creatingGame ? 'Creating...' : 'Create game'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Generate / Reset / Delete Modal */}
      <ConfirmModal
        open={confirmAction !== null}
        tone={confirmAction?.type === 'generate' ? 'primary' : 'danger'}
        busy={confirmBusy}
        title={
          confirmAction?.type === 'generate'
            ? 'Generate Secret Santa matches?'
            : confirmAction?.type === 'reset'
              ? 'Reset this Secret Santa game?'
              : 'Delete this Secret Santa game?'
        }
        description={
          confirmAction?.type === 'generate'
            ? `This will randomly assign all ${confirmAction.game.participantCount} participants so everyone gives one gift, receives one gift, and nobody draws themselves. Assignments stay locked unless you reset the game.`
            : confirmAction?.type === 'reset'
              ? 'Resetting clears the current assignments and invalidates every previously shared participant link. You will be able to edit the guest list and draw new matches.'
              : `This will permanently delete "${confirmAction?.game.name ?? ''}", all participants, and all secret links. This cannot be undone.`
        }
        confirmLabel={
          confirmAction?.type === 'generate'
            ? 'Generate matches'
            : confirmAction?.type === 'reset'
              ? 'Yes, reset game'
              : 'Yes, delete game'
        }
        onConfirm={handleConfirmAction}
        onCancel={() => !confirmBusy && setConfirmAction(null)}
      />
    </main>
  );
}
