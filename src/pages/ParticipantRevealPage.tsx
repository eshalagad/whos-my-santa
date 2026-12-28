import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { EyeOff, Gift, Lock } from 'lucide-react';
import { api } from '../api';
import type { RevealPreview } from '../types';

interface ParticipantRevealPageProps {
  participantToken: string;
}

const GIFT_CLOSED_IMG = '/src/assets/images/gift_box_closed_1798470425886.jpg';
const GIFT_OPEN_IMG = '/src/assets/images/gift_box_open_1798470424639.jpg';

const CONFETTI_BURST = [
  { tx: '-115px', ty: '-110px', rot: '-210deg', color: '#f2b8cc', kind: 'ribbon' },
  { tx: '-80px', ty: '-150px', rot: '180deg', color: '#b7daf5', kind: 'star' },
  { tx: '-38px', ty: '-165px', rot: '-140deg', color: '#cbb9ee', kind: 'dot' },
  { tx: '12px', ty: '-172px', rot: '240deg', color: '#a8dec6', kind: 'ribbon' },
  { tx: '64px', ty: '-154px', rot: '-190deg', color: '#e8c474', kind: 'star' },
  { tx: '112px', ty: '-116px', rot: '220deg', color: '#f2b8cc', kind: 'dot' },
  { tx: '-128px', ty: '-45px', rot: '-260deg', color: '#a8dec6', kind: 'star' },
  { tx: '126px', ty: '-48px', rot: '260deg', color: '#cbb9ee', kind: 'ribbon' },
  { tx: '-74px', ty: '-72px', rot: '150deg', color: '#e8c474', kind: 'dot' },
  { tx: '78px', ty: '-78px', rot: '-160deg', color: '#b7daf5', kind: 'star' },
  { tx: '-18px', ty: '-128px', rot: '200deg', color: '#f2b8cc', kind: 'ribbon' },
  { tx: '34px', ty: '-124px', rot: '-210deg', color: '#b7daf5', kind: 'dot' },
];

export function ParticipantRevealPage({ participantToken }: ParticipantRevealPageProps) {
  const [preview, setPreview] = useState<RevealPreview | null>(null);
  const [recipientName, setRecipientName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [imgClosedError, setImgClosedError] = useState(false);
  const [imgOpenError, setImgOpenError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRecipientName(null);
    setShowConfetti(false);

    api
      .getRevealPreview(participantToken)
      .then((res) => {
        if (!active) return;
        setPreview(res);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'This Secret Santa link could not be found.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [participantToken]);

  async function handleReveal() {
    if (opening || !preview) return;
    setOpening(true);
    setError('');

    const waitAnim = new Promise((resolve) => window.setTimeout(resolve, 780));
    try {
      const [result] = await Promise.all([api.openReveal(participantToken), waitAnim]);
      setPreview({
        eventName: result.eventName,
        exchangeDate: result.exchangeDate,
        budget: result.budget,
        note: result.note,
        participantName: result.participantName,
        hasRevealed: true,
        revealedAt: result.revealedAt,
      });
      setRecipientName(result.recipientName);
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 1600);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to open your gift box right now. Please try again.'
      );
    } finally {
      setOpening(false);
    }
  }

  function handleHideAgain() {
    setRecipientName(null);
    setShowConfetti(false);
  }

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] max-w-xl flex-col items-center justify-center px-5 pb-12 pt-4">
      {loading ? (
        <div className="soft-card flex w-full flex-col items-center rounded-[32px] p-8 sm:p-10 text-center">
          <div className="h-44 w-44 animate-pulse rounded-full bg-blush/40" />
          <div className="mt-6 h-7 w-56 animate-pulse rounded-xl bg-lavender/60" />
          <div className="mt-3 h-4 w-44 animate-pulse rounded-lg bg-line/70" />
          <div className="mt-8 h-12 w-full animate-pulse rounded-2xl bg-blush/50" />
        </div>
      ) : error && !preview ? (
        <div className="soft-card flex w-full flex-col items-center rounded-[32px] p-8 sm:p-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blush/60 text-blush-deep">
            <Gift className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-plum">
            Oops, this link isn&apos;t active
          </h1>
          <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-plum-soft">{error}</p>
          <p className="mt-5 text-xs text-plum-soft">
            Ask your Secret Santa organizer to share your latest link.
          </p>
        </div>
      ) : preview ? (
        <section className="soft-card relative w-full overflow-hidden rounded-[32px] px-6 py-9 text-center sm:px-10 sm:py-11">
          <p className="text-xs font-medium text-blush-deep">Welcome to Secret Santa!</p>
          <h1
            className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-plum sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            {preview.eventName}
          </h1>

          {(preview.exchangeDate || preview.budget) && (
            <p className="mt-2 text-sm text-plum-soft">
              {preview.exchangeDate && <span>{preview.exchangeDate}</span>}
              {preview.exchangeDate && preview.budget && (
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
              )}
              {preview.budget && <span>{preview.budget}</span>}
            </p>
          )}

          {/* Gift Box Stage */}
          <div className="relative mx-auto mt-6 flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
            {/* Confetti burst layer */}
            {showConfetti && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {CONFETTI_BURST.map((piece, idx) => {
                  const style = {
                    '--tx': piece.tx,
                    '--ty': piece.ty,
                    '--rot': piece.rot,
                    color: piece.color,
                    animationDelay: `${idx * 22}ms`,
                  } as CSSProperties;
                  return (
                    <span key={idx} className="confetti-piece absolute" style={style}>
                      {piece.kind === 'star' ? (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M8 1l1.8 4.9L15 8l-5.2 2.1L8 15l-1.8-4.9L1 8l5.2-2.1L8 1z" />
                        </svg>
                      ) : piece.kind === 'ribbon' ? (
                        <span
                          className="block h-3.5 w-2 rounded-xs"
                          style={{ backgroundColor: piece.color }}
                        />
                      ) : (
                        <span
                          className="block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: piece.color }}
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            )}

            {recipientName ? (
              !imgOpenError ? (
                <img
                  src={GIFT_OPEN_IMG}
                  alt="Opened pastel pink gift box bursting with confetti, stars, and snowflakes"
                  referrerPolicy="no-referrer"
                  onError={() => setImgOpenError(true)}
                  className="animate-reveal-pop h-52 w-52 object-contain pastel-wash-art sm:h-60 sm:w-60"
                />
              ) : (
                <div className="animate-reveal-pop flex h-40 w-40 items-center justify-center rounded-3xl bg-mint/60 text-mint-ink">
                  <Gift className="h-16 w-16" aria-hidden="true" />
                </div>
              )
            ) : !imgClosedError ? (
              <img
                src={GIFT_CLOSED_IMG}
                alt="Closed pastel pink gift box with lavender satin ribbon bow"
                referrerPolicy="no-referrer"
                onError={() => setImgClosedError(true)}
                className={`h-52 w-52 object-contain pastel-wash-art sm:h-60 sm:w-60 ${
                  opening ? 'animate-gift-wiggle' : 'animate-gift-float'
                }`}
              />
            ) : (
              <div
                className={`flex h-40 w-40 items-center justify-center rounded-3xl bg-blush/70 text-blush-deep ${
                  opening ? 'animate-gift-wiggle' : 'animate-gift-float'
                }`}
              >
                <Gift className="h-16 w-16" aria-hidden="true" />
              </div>
            )}
          </div>

          {!recipientName ? (
            <div className="mt-2">
              <p className="font-display text-2xl font-medium text-plum">
                Hi, {preview.participantName}!
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-plum-soft">
                {preview.hasRevealed
                  ? 'Your Secret Santa match is safely tucked away. Tap below whenever you want to peek again.'
                  : 'Make sure nobody is looking over your shoulder, then tap the button to unwrap your gift match.'}
              </p>

              {preview.note && (
                <p className="mx-auto mt-4 max-w-sm rounded-2xl bg-butter/80 px-4 py-2.5 text-xs leading-relaxed text-butter-ink">
                  {preview.note}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-[#efc6cf] bg-[#fdf1f4] px-4 py-2.5 text-sm text-[#8e2943]"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={opening}
                onClick={handleReveal}
                className="mt-7 inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-blush-deep px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-transform hover:bg-blush-hover active:scale-[0.98] cursor-pointer disabled:opacity-75"
              >
                <Gift className="h-5 w-5" aria-hidden="true" />
                <span>{opening ? 'Unwrapping...' : 'Reveal My Secret Santa'}</span>
              </button>
            </div>
          ) : (
            <div className="animate-reveal-pop mt-2">
              <p className="text-sm font-medium text-plum-soft">
                Hi {preview.participantName}, your match is ready!
              </p>
              <div className="mt-4 rounded-3xl bg-gradient-to-br from-blush/55 via-cream to-baby-blue/55 px-6 py-7 border border-line">
                <p className="text-sm text-plum-soft">You&apos;re the Secret Santa for</p>
                <p className="mt-2 font-display text-4xl font-semibold tracking-tight text-plum break-words sm:text-5xl">
                  {recipientName}!
                </p>
              </div>

              {preview.note && (
                <p className="mx-auto mt-4 max-w-sm text-xs leading-relaxed text-plum-soft">
                  {preview.note}
                </p>
              )}

              <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-lavender/50 px-4 py-3 text-left text-xs leading-relaxed text-lavender-ink">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Keep this a secret! Do not tell anyone who you drew until the gift exchange. You
                  can reopen this same link anytime if you need a reminder.
                </span>
              </div>

              <button
                type="button"
                onClick={handleHideAgain}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-cream px-5 py-2.5 text-sm font-medium text-plum hover:bg-blush/40 transition-colors cursor-pointer"
              >
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span>Hide name again</span>
              </button>
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
