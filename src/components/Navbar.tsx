import { SITE_CONTENT } from '../content/siteContent';

interface NavbarProps {
  visible: boolean;
  solid: boolean;
  activeSection: string;
}

export function Navbar({ visible, solid, activeSection }: NavbarProps) {
  return (
    <header
      className={`site-header${visible ? ' is-visible' : ''}${solid ? ' is-solid' : ''}`}
      inert={!visible ? true : undefined}
    >
      <div className="site-header__inner">
        <a
          className="site-header__brand"
          href="#home"
          aria-label={`${SITE_CONTENT.brand.name} home`}
        >
          {SITE_CONTENT.brand.name}
        </a>

        <nav
          className="site-nav"
          aria-label={SITE_CONTENT.accessibility.navAriaLabel}
        >
          <ul className="site-nav__list">
            {SITE_CONTENT.nav.map((item) => {
              const isCurrent = activeSection === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className="site-nav__link"
                    aria-current={isCurrent ? 'page' : undefined}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
