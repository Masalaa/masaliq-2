import { useEffect, useId, useState } from 'react';
import { setCartOpen, useCart } from '../lib/cartStore';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
] as const;

function normalizePath(path: string): string {
  const clean = path.split('#')[0].split('?')[0];
  if (!clean || clean === '/') return '/';
  return clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

function LotusMark() {
  const gradId = useId();
  return (
    <svg
      className="nav-island__lotus"
      viewBox="0 0 64 44"
      width="26"
      height="18"
      aria-hidden="true"
    >
      <path
        d="M32 3c5 11 7 19 0 30-7-11-5-19 0-30zM16 14c9 3 14 9 15 19-10-1-15-8-15-19zm32 0c0 11-5 18-15 19 1-10 6-16 15-19zM5 27c8-1 16 2 24 8-10 2-18-1-24-8zm54 0c-6 7-14 10-24 8 8-6 16-9 24-8z"
        fill={`url(#${gradId})`}
      />
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3DC9E" />
          <stop offset="55%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C23" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function BagIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 8h12l1.2 12.2a1.6 1.6 0 0 1-1.6 1.8H6.4a1.6 1.6 0 0 1-1.6-1.8L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

export function Navbar() {
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const { itemCount } = useCart();

  useEffect(() => {
    const syncPath = () => {
      setCurrentPath(normalizePath(window.location.pathname));
      setMobileOpen(false);
    };

    syncPath();
    document.addEventListener('astro:page-load', syncPath);
    document.addEventListener('astro:after-swap', syncPath);
    window.addEventListener('popstate', syncPath);
    return () => {
      document.removeEventListener('astro:page-load', syncPath);
      document.removeEventListener('astro:after-swap', syncPath);
      window.removeEventListener('popstate', syncPath);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <>
      <header className="nav-islands" aria-label="Primary navigation">
        {/* Desktop Split Floating Glass Islands */}
        <div className="nav-islands__desktop">
          <a href="/" className="nav-island nav-island--brand" aria-label="MASALIQ home">
            <LotusMark />
            <span className="nav-island__wordmark">MASALIQ</span>
          </a>

          <div className="nav-island nav-island--menu">
            <nav aria-label="Main">
              <ul className="nav-island__list">
                {NAV_LINKS.map((link) => {
                  const isActive = currentPath === link.href;
                  return (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className={`nav-island__link${isActive ? ' is-active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <span className="nav-island__divider" aria-hidden="true" />

            <button
              type="button"
              className="nav-island__cart"
              aria-label={`Open shopping bag (${itemCount} items)`}
              onClick={() => setCartOpen(true)}
            >
              <BagIcon />
              <span className="nav-island__badge" data-testid="cart-badge">
                {itemCount}
              </span>
            </button>

            <a href="/products#signature-box" className="nav-island__cta">
              Shop Box
            </a>
          </div>
        </div>

        {/* Mobile Compact Floating Glass Bar (< 768px) */}
        <div className="nav-islands__mobile">
          <a href="/" className="nav-mobile__brand" aria-label="MASALIQ home">
            <LotusMark />
            <span className="nav-island__wordmark">MASALIQ</span>
          </a>

          <div className="nav-mobile__actions">
            <button
              type="button"
              className="nav-island__cart"
              aria-label={`Open shopping bag (${itemCount} items)`}
              onClick={() => setCartOpen(true)}
            >
              <BagIcon />
              <span className="nav-island__badge">{itemCount}</span>
            </button>

            <button
              type="button"
              className={`nav-mobile__toggle${mobileOpen ? ' is-open' : ''}`}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Obsidian Glass Drawer */}
      <div
        className={`mobile-drawer${mobileOpen ? ' is-open' : ''}`}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen ? true : undefined}
      >
        <nav className="mobile-drawer__nav" aria-label="Mobile menu">
          {NAV_LINKS.map((link) => {
            const isActive = currentPath === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                className={`mobile-drawer__link${isActive ? ' is-active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href="/products#signature-box"
            className="mobile-drawer__cta"
            onClick={() => setMobileOpen(false)}
          >
            Shop 5-Spice Signature Box
          </a>
        </nav>
        <p className="mobile-drawer__note">
          Small-batch roasted in Kerala &bull; Ships across the US
        </p>
      </div>
    </>
  );
}
