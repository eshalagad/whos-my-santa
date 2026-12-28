interface HeaderProps {
  route: string;
  adminEmail: string | null;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function Header({ route, adminEmail, onNavigate, onLogout }: HeaderProps) {
  const isReveal = route.startsWith('/reveal');

  if (isReveal) {
    return (
      <header className="relative z-20 flex items-center justify-center px-5 py-5">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="font-display text-lg font-semibold tracking-tight text-plum whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blush-deep rounded-md"
        >
          Who&apos;s My Santa?
        </button>
      </header>
    );
  }

  return (
    <header className="relative z-20 border-b border-line/80 bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="font-display text-xl font-semibold tracking-tight text-plum whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blush-deep rounded-md"
        >
          Who&apos;s My Santa?
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-plum-soft">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="hover:text-plum transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
          >
            Home
          </button>
          <a
            href="#how-it-works"
            onClick={(e) => {
              if (route !== '/') {
                e.preventDefault();
                onNavigate('/');
                setTimeout(() => {
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }
            }}
            className="hover:text-plum transition-colors whitespace-nowrap shrink-0 py-1"
          >
            How it works
          </a>
          <a
            href="#privacy"
            onClick={(e) => {
              if (route !== '/') {
                e.preventDefault();
                onNavigate('/');
                setTimeout(() => {
                  document.getElementById('privacy')?.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }
            }}
            className="hover:text-plum transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Privacy
          </a>
          {adminEmail && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="hover:text-plum transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              Dashboard
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {adminEmail ? (
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-4 py-2 text-sm font-medium text-plum bg-white border border-line rounded-xl hover:bg-blush/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/admin/login')}
              className="min-h-[40px] px-5 py-2 text-sm font-medium text-white bg-blush-deep rounded-xl hover:bg-blush-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Admin login
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
