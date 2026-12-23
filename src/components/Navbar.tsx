import { useEffect, useId, useState } from 'react';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'products', label: 'Spices', href: '#products' },
  { id: 'supply', label: 'Supply', href: '#supply' },
  { id: 'process', label: 'Process', href: '#process' },
  { id: 'enquire', label: 'Enquire', href: '#enquire' },
] as const;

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

function smoothJump(href: string, onDone?: () => void) {
  const id = href.replace('#', '');
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    onDone?.();
    return true;
  }
  return false;
}

export function Navbar() {
  const [activeId, setActiveId] = useState<string>('home');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [onHero, setOnHero] = useState<boolean>(true);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById('home');
      if (!hero) {
        setOnHero(window.scrollY < window.innerHeight * 0.9);
        return;
      }
      // Show floating navbar ONLY while the landing hero video is active (hide before Screen 2+)
      const rect = hero.getBoundingClientRect();
      const hideThreshold = window.innerHeight * 2.15;
      const stillOnHero = rect.bottom > hideThreshold;
      setOnHero(stillOnHero);
      if (!stillOnHero) {
        setMobileOpen(false);
        setActiveId('products');
      } else {
        setActiveId('home');
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('astro:page-load', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('astro:page-load', onScroll);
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

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    id?: string,
  ) => {
    if (smoothJump(href, () => setMobileOpen(false))) {
      e.preventDefault();
      if (id) setActiveId(id);
    }
  };

  return (
    <>
      <header
        className={`nav-islands${onHero ? ' is-hero-visible' : ' is-hero-hidden'}`}
        aria-label="Primary navigation"
        inert={!onHero ? true : undefined}
      >
        {/* Desktop Split Floating Glass Islands */}
        <div className="nav-islands__desktop">
          <a
            href="#home"
            className="nav-island nav-island--brand"
            aria-label="MASALIQ home"
            onClick={(e) => handleNavClick(e, '#home', 'home')}
          >
            <LotusMark />
            <span className="nav-island__wordmark">MASALIQ</span>
          </a>

          <div className="nav-island nav-island--menu">
            <nav aria-label="Main">
              <ul className="nav-island__list">
                {NAV_LINKS.map((link) => {
                  const isActive = activeId === link.id;
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        className={`nav-island__link${isActive ? ' is-active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={(e) => handleNavClick(e, link.href, link.id)}
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <span className="nav-island__divider" aria-hidden="true" />

            <a
              href="#enquire"
              className="nav-island__cta"
              onClick={(e) => handleNavClick(e, '#enquire', 'enquire')}
            >
              Enquire to Order
            </a>
          </div>
        </div>

        {/* Mobile Compact Floating Glass Bar (< 768px) */}
        <div className="nav-islands__mobile">
          <a
            href="#home"
            className="nav-mobile__brand"
            aria-label="MASALIQ home"
            onClick={(e) => handleNavClick(e, '#home', 'home')}
          >
            <LotusMark />
            <span className="nav-island__wordmark">MASALIQ</span>
          </a>

          <div className="nav-mobile__actions">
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
            const isActive = activeId === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                className={`mobile-drawer__link${isActive ? ' is-active' : ''}`}
                onClick={(e) => handleNavClick(e, link.href, link.id)}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href="#enquire"
            className="mobile-drawer__cta"
            onClick={(e) => handleNavClick(e, '#enquire', 'enquire')}
          >
            Enquire to Order
          </a>
        </nav>
        <p className="mobile-drawer__note">
          Single-origin Kerala spices &bull; Direct India-to-US supply
        </p>
      </div>
    </>
  );
}
