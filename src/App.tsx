import { useCallback, useEffect, useState } from 'react';
import { FlavorShowcase } from './components/FlavorShowcase';
import { Navbar } from './components/Navbar';
import { ScrollHero } from './components/ScrollHero';
import { Sections } from './components/Sections';
import { SITE_CONTENT } from './content/siteContent';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function App() {
  const reducedMotion = usePrefersReducedMotion();
  const [navVisible, setNavVisible] = useState<boolean>(reducedMotion);
  const [belowHero, setBelowHero] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string>('home');

  useEffect(() => {
    setNavVisible(reducedMotion);
    if (reducedMotion) {
      setBelowHero(false);
    }
  }, [reducedMotion]);

  // Keep page metadata synced with single content file
  useEffect(() => {
    document.title = SITE_CONTENT.brand.pageTitle;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) {
      desc.setAttribute('content', SITE_CONTENT.brand.metaDescription);
    }
  }, []);

  // Track active section via IntersectionObserver for aria-current="page"
  useEffect(() => {
    const ids = ['home', 'products', 'about', 'contact'];
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 },
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [reducedMotion]);

  const handleNavVisibilityChange = useCallback((visible: boolean) => {
    setNavVisible(visible);
  }, []);

  const handleBelowHeroChange = useCallback((below: boolean) => {
    setBelowHero(below);
  }, []);

  return (
    <>
      <a href="#products-heading" className="skip-link visually-hidden">
        {SITE_CONTENT.accessibility.skipToContent}
      </a>

      <Navbar
        visible={reducedMotion || navVisible}
        solid={reducedMotion || belowHero}
        activeSection={activeSection}
      />

      <main>
        <ScrollHero
          reducedMotion={reducedMotion}
          onNavVisibilityChange={handleNavVisibilityChange}
          onBelowHeroChange={handleBelowHeroChange}
        />
        <FlavorShowcase />
        <Sections />
      </main>
    </>
  );
}

export default App;
