import { useState } from 'react';
import { Gift, ArrowRight, Lock, Share2 } from 'lucide-react';

interface LandingPageProps {
  isSignedIn: boolean;
  onNavigate: (path: string) => void;
}

const HERO_IMG = '/src/assets/images/hero_santa_village_1798470423410.jpg';
const TREE_IMG = '/src/assets/images/pastel_christmas_tree_1798470426086.jpg';

export function LandingPage({ isSignedIn, onNavigate }: LandingPageProps) {
  const [heroError, setHeroError] = useState(false);
  const [treeError, setTreeError] = useState(false);

  return (
    <main className="relative z-10">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-16 sm:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-blush-deep">Holiday gift exchange</p>
            <h1
              className="mt-3 font-display text-4xl font-semibold leading-[1.12] tracking-tight text-plum sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              A cozy, private way to run Secret Santa.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-plum-soft">
              Add your group, draw secret names with one tap, and send each friend their own
              gift-reveal link over WhatsApp or text. No accounts for guests, no spoilers for anyone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? '/admin' : '/admin/login')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-blush-deep px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blush-hover cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isSignedIn ? 'Open admin dashboard' : 'Organize a gift exchange'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-6 text-xs text-plum-soft">
              Minimum 3 friends · No self-matches · Works on any phone
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[28px] border border-line bg-[#fcf9f3] shadow-[0_20px_50px_-24px_rgba(132,99,134,0.22)]">
              {!heroError ? (
                <img
                  src={HERO_IMG}
                  alt="Pastel wrapped gift boxes in pink, lavender, baby blue, and mint green nestled among snowy Christmas pine trees"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroError(true)}
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-blush via-cream to-baby-blue p-8 text-center">
                  <Gift className="h-12 w-12 text-blush-deep" aria-hidden="true" />
                  <p className="font-display text-xl text-plum">Who&apos;s My Santa?</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl border-t border-line/80 px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="max-w-xl">
          <h2
            className="font-display text-3xl font-semibold tracking-tight text-plum"
            style={{ textWrap: 'balance' }}
          >
            Three simple steps from list to unwrapping.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-plum-soft">
            Designed so the organizer sets everything up in under two minutes and every participant
            simply taps a link on their phone.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <article className="soft-surface rounded-3xl p-7">
            <span className="font-display text-sm font-semibold text-blush-deep">01</span>
            <h3 className="mt-2 font-display text-xl font-semibold text-plum">
              Build your guest list
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-plum-soft">
              Create your event, add at least three names, and optionally include a gift budget or
              exchange date note for everyone to see.
            </p>
          </article>

          <article className="soft-surface rounded-3xl p-7">
            <span className="font-display text-sm font-semibold text-lavender-ink">02</span>
            <h3 className="mt-2 font-display text-xl font-semibold text-plum">
              Draw random matches
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-plum-soft">
              Click Generate Secret Santa to create one fair, locked assignment per person—never
              matched with themselves and never duplicated.
            </p>
          </article>

          <article className="soft-surface rounded-3xl p-7">
            <span className="font-display text-sm font-semibold text-mint-ink">03</span>
            <h3 className="mt-2 font-display text-xl font-semibold text-plum">
              Share private links
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-plum-soft">
              Copy each person&apos;s unique link or send it straight on WhatsApp. Opening it reveals
              only their match inside an animated gift box.
            </p>
          </article>
        </div>
      </section>

      {/* Privacy Promise */}
      <section
        id="privacy"
        className="mx-auto max-w-6xl border-t border-line/80 px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="grid items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="mx-auto max-w-[260px] overflow-hidden rounded-3xl border border-line bg-[#fdfbf8] p-4 shadow-[0_14px_34px_-18px_rgba(132,99,134,0.16)]">
              {!treeError ? (
                <img
                  src={TREE_IMG}
                  alt="Soft mint watercolor Christmas tree with pastel pink, lavender, and baby blue ornaments"
                  referrerPolicy="no-referrer"
                  onError={() => setTreeError(true)}
                  className="aspect-[3/4] w-full object-contain pastel-wash-art"
                />
              ) : (
                <div className="flex aspect-[3/4] w-full items-center justify-center rounded-2xl bg-mint/40">
                  <Gift className="h-12 w-12 text-mint-ink" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-8">
            <h2
              className="font-display text-3xl font-semibold tracking-tight text-plum"
              style={{ textWrap: 'balance' }}
            >
              Kept genuinely secret—even from the organizer.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-plum-soft">
              Assignments are generated and stored on the server. They are never shown on the admin
              dashboard and never bundled into your browser code. Each unguessable link unlocks a
              single person&apos;s gift match, and stays fixed whenever they refresh or reopen it.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-baby-blue text-baby-blue-ink">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-plum">Unique private links</h3>
                  <p className="mt-1 text-sm leading-relaxed text-plum-soft">
                    Every guest receives an unguessable token link tied strictly to their own draw.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-mint-ink">
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-plum">Ready for WhatsApp</h3>
                  <p className="mt-1 text-sm leading-relaxed text-plum-soft">
                    Send each friend their greeting and reveal link directly from the dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line/80 bg-white/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-plum-soft sm:flex-row sm:px-8">
          <p className="font-display text-sm font-medium text-plum">Who&apos;s My Santa?</p>
          <p>Warm holiday gifting · Private random Secret Santa draws</p>
        </div>
      </footer>
    </main>
  );
}
