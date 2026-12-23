import { useEffect, useState, type FormEvent } from 'react';
import { FLAVORS } from '../content/flavorsData';
import { submitEnquiry, type TradeEnquiryResult } from '../utils/submitEnquiry';

const FORMAT_OPTIONS = [
  'Whole / Raw',
  'Cold-Ground',
  'Private Label',
] as const;

interface SubmittedSummary {
  result: TradeEnquiryResult;
  spices: string[];
  formats: string[];
  name: string;
}

export function TradeEnquirySection() {
  const [selectedSpices, setSelectedSpices] = useState<string[]>(['Garam Masala']);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(['Cold-Ground']);
  const [showNote, setShowNote] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState<SubmittedSummary | null>(null);

  // Pre-select spice when triggered from Screen 2's FlavorDetailDrawer
  useEffect(() => {
    const onPreselect = (e: Event) => {
      const spiceName = (e as CustomEvent<string>).detail;
      if (!spiceName) return;
      setSummary(null);
      setSelectedSpices((prev) =>
        prev.includes(spiceName) ? prev : [...prev, spiceName],
      );
    };
    window.addEventListener('masaliq:enquire-spice', onPreselect);
    return () => window.removeEventListener('masaliq:enquire-spice', onPreselect);
  }, []);

  const toggleSpice = (spice: string) => {
    setSelectedSpices((prev) =>
      prev.includes(spice) ? prev.filter((s) => s !== spice) : [...prev, spice],
    );
  };

  const toggleFormat = (fmt: string) => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt],
    );
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    const form = e.currentTarget;
    const data = new FormData(form);

    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const company = String(data.get('company') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();

    setSubmitting(true);
    const result = await submitEnquiry({
      name,
      company: company || 'Private Inquiry',
      email,
      spices: selectedSpices,
      formats: selectedFormats,
      quantity: '',
      destination: '',
      message,
      timestamp: new Date().toISOString(),
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error ?? 'Unable to submit enquiry right now.');
      return;
    }

    setSummary({
      result,
      spices: [...selectedSpices],
      formats: [...selectedFormats],
      name,
    });
    form.reset();
    setShowNote(false);
  };

  return (
    <section
      id="enquire"
      className="enquire-section"
      aria-labelledby="enquire-heading"
    >
      <div className="trade-container enquire-mini-wrap">
        <header className="enquire-mini-header">
          <p className="trade-eyebrow">Direct Export Desk</p>
          <h2 id="enquire-heading" className="trade-heading">
            Enquire to Order
          </h2>
          <p className="enquire-mini-sub">
            Tap the spices you want, leave your name and email, and we’ll reply within 24 hours with samples and landed US pricing.
          </p>
        </header>

        {summary ? (
          <div className="enquire-receipt" role="status" aria-live="polite">
            <span className="enquire-receipt__mark" aria-hidden="true">&#10022;</span>
            <p className="enquire-confirm__eyebrow">Request Logged</p>
            <h3 className="enquire-confirm__title">
              {summary.result.referenceId}
            </h3>
            <p className="enquire-confirm__body">
              Thank you, {summary.name}. Our Kerala export desk will follow up within 24 hours with tailored pricing and sample options.
            </p>
            <div className="enquire-receipt__chips">
              {(summary.spices.length > 0 ? summary.spices : ['All 5 Spices']).map((s) => (
                <span key={s} className="enquire-receipt__chip">
                  {s}
                </span>
              ))}
              {summary.formats.map((f) => (
                <span key={f} className="enquire-receipt__chip is-gold">
                  {f}
                </span>
              ))}
            </div>
            <div className="enquire-receipt__actions">
              <button
                type="button"
                className="btn-outline-gold"
                onClick={() => setSummary(null)}
              >
                New Enquiry
              </button>
              <a className="enquire-fallback-link" href="mailto:export@masaliqspices.com">
                export@masaliqspices.com
              </a>
            </div>
          </div>
        ) : (
          <form className="enquire-mini-form" onSubmit={handleSubmit}>
            {/* Step 1: Visual Product Chips with real mini spice cutouts */}
            <div className="enquire-visual-picker" role="group" aria-label="Select spices">
              {FLAVORS.map((flavor) => {
                const active = selectedSpices.includes(flavor.name);
                return (
                  <button
                    key={flavor.id}
                    type="button"
                    aria-pressed={active}
                    className={`spice-pick${active ? ' is-active' : ''}`}
                    style={{ '--pick-glow': flavor.glowColor } as React.CSSProperties}
                    onClick={() => toggleSpice(flavor.name)}
                  >
                    <span className="spice-pick__img" aria-hidden="true">
                      <img src={flavor.ingredients[0].image} alt="" loading="lazy" />
                    </span>
                    <span className="spice-pick__name">{flavor.shortName}</span>
                    <span className="spice-pick__check" aria-hidden="true">
                      {active ? '✓' : '+'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Step 2: Single-Line Format Switcher */}
            <div className="format-strip" role="group" aria-label="Preferred format">
              {FORMAT_OPTIONS.map((fmt) => {
                const active = selectedFormats.includes(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={active}
                    className={`format-chip${active ? ' is-active' : ''}`}
                    onClick={() => toggleFormat(fmt)}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>

            {/* Step 3: Minimalist 3-Field Identity Bar */}
            <div className="enquire-mini-fields">
              <div className="u-field">
                <label htmlFor="enq-name">Your Name *</label>
                <input
                  id="enq-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Alex Rivera"
                />
              </div>

              <div className="u-field">
                <label htmlFor="enq-email">Work Email *</label>
                <input
                  id="enq-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="alex@brand.com"
                />
              </div>

              <div className="u-field">
                <label htmlFor="enq-company">Company / City</label>
                <input
                  id="enq-company"
                  name="company"
                  type="text"
                  autoComplete="organization"
                  placeholder="Optional"
                />
              </div>
            </div>

            {/* Optional Expandable Note (keeps viewport razor-minimal!) */}
            {showNote ? (
              <div className="u-field enquire-note-open">
                <label htmlFor="enq-msg">Volume, Mesh Size or Timeline (Optional)</label>
                <textarea
                  id="enq-msg"
                  name="message"
                  rows={2}
                  placeholder="e.g., 50 kg trial lot to New York, 60-mesh powder"
                />
              </div>
            ) : (
              <div className="enquire-note-toggle-row">
                <button
                  type="button"
                  className="enquire-note-toggle"
                  onClick={() => setShowNote(true)}
                >
                  + Add volume or custom note
                </button>
              </div>
            )}

            {errorMsg && (
              <p className="enquire-error" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="enquire-mini-actions">
              <button type="submit" className="btn-gold enquire-mini-btn" disabled={submitting}>
                {submitting ? 'Sending…' : 'Request Quote →'}
              </button>
              <a className="enquire-fallback-link" href="mailto:export@masaliqspices.com">
                or email export@masaliqspices.com
              </a>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
