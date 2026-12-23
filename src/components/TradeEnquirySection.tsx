import { useEffect, useState, type FormEvent } from 'react';
import { FLAVORS } from '../content/flavorsData';
import { submitEnquiry, type TradeEnquiryResult } from '../utils/submitEnquiry';

type InquiryType = 'Sample Kit' | 'Wholesale Quote' | 'Private Label';

const INQUIRY_TYPES: { id: InquiryType; cta: string }[] = [
  { id: 'Sample Kit', cta: 'Request Sample Kit' },
  { id: 'Wholesale Quote', cta: 'Request Trade Quote' },
  { id: 'Private Label', cta: 'Start Private Label Brief' },
];

const FORMAT_OPTIONS = [
  'Whole Botanicals',
  'Cold-Ground',
  'Custom Blend',
] as const;

interface SubmittedSummary {
  result: TradeEnquiryResult;
  inquiryType: InquiryType;
  spices: string[];
  formats: string[];
  name: string;
  location: string;
}

export function TradeEnquirySection() {
  const [inquiryType, setInquiryType] = useState<InquiryType>('Sample Kit');
  const [selectedSpices, setSelectedSpices] = useState<string[]>(['Garam Masala']);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(['Cold-Ground']);
  const [showSpecs, setShowSpecs] = useState(false);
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

  const allSelected = selectedSpices.length === FLAVORS.length;

  const toggleSpice = (spice: string) => {
    setSelectedSpices((prev) =>
      prev.includes(spice) ? prev.filter((s) => s !== spice) : [...prev, spice],
    );
  };

  const toggleAllSpices = () => {
    setSelectedSpices(allSelected ? [FLAVORS[0].name] : FLAVORS.map((f) => f.name));
  };

  const toggleFormat = (fmt: string) => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt],
    );
  };

  const activeCta =
    INQUIRY_TYPES.find((t) => t.id === inquiryType)?.cta ?? 'Send Inquiry';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    const form = e.currentTarget;
    const data = new FormData(form);

    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const company = String(data.get('company') ?? '').trim();
    const location = String(data.get('location') ?? '').trim();
    const volume = String(data.get('volume') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();

    const combinedNotes = [
      `Inquiry Type: ${inquiryType}`,
      volume ? `Estimated Volume: ${volume}` : '',
      message,
    ]
      .filter(Boolean)
      .join(' | ');

    setSubmitting(true);
    const result = await submitEnquiry({
      name,
      company: company || 'Private Inquiry',
      email,
      spices: selectedSpices,
      formats: selectedFormats,
      quantity: volume,
      destination: location,
      message: combinedNotes,
      timestamp: new Date().toISOString(),
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error ?? 'Unable to submit your inquiry right now.');
      return;
    }

    setSummary({
      result,
      inquiryType,
      spices: [...selectedSpices],
      formats: [...selectedFormats],
      name,
      location,
    });
    form.reset();
    setShowSpecs(false);
  };

  return (
    <section
      id="enquire"
      className="enquire-section"
      aria-labelledby="enquire-heading"
    >
      <div className="trade-container enquire-grid">
        {/* Left Calm Editorial Column */}
        <div className="enquire-editorial">
          <p className="enq-eyebrow">US Wholesale &amp; Trade</p>
          <h2 id="enquire-heading" className="enquire-title">
            Request a Sample or Trade Quote.
          </h2>
          <p className="enquire-lead">
            For chefs, specialty grocers, roasters, and CPG brands across the
            US. Pick your spices and we&apos;ll send lot specs, lab reports, and
            landed pricing.
          </p>

          <dl className="enquire-meta">
            <div>
              <dt>US Ports</dt>
              <dd>New York / NJ &middot; Los Angeles &middot; Houston</dd>
            </div>
            <div>
              <dt>Samples</dt>
              <dd>Direct dispatch in 5 business days</dd>
            </div>
            <div>
              <dt>Direct Desk</dt>
              <dd>
                <a href="mailto:export@masaliqspices.com">
                  export@masaliqspices.com
                </a>
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Ultra-Minimal US B2B Inquiry Form */}
        <div className="enquire-panel">
          {summary ? (
            <div className="enquire-receipt" role="status" aria-live="polite">
              <p className="enquire-receipt__eyebrow">
                {summary.inquiryType} Received
              </p>
              <h3 className="enquire-receipt__id">
                {summary.result.referenceId}
              </h3>
              <p className="enquire-receipt__body">
                Thanks, {summary.name}. Our trade desk will reply within one
                business day (EST) with origin specs, COA availability, and next
                steps{summary.location ? ` for ${summary.location}` : ''}.
              </p>
              <div className="enquire-receipt__chips">
                {(summary.spices.length > 0 ? summary.spices : ['All 5 Spices']).map(
                  (s) => (
                    <span key={s} className="enquire-receipt__chip is-solid">
                      {s}
                    </span>
                  ),
                )}
                {summary.formats.map((f) => (
                  <span key={f} className="enquire-receipt__chip">
                    {f}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="enq-reset-btn"
                onClick={() => setSummary(null)}
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form className="enq-form" onSubmit={handleSubmit}>
              {/* Intent Segmented Bar */}
              <div
                className="enq-segment"
                role="radiogroup"
                aria-label="Inquiry type"
              >
                {INQUIRY_TYPES.map((item) => {
                  const active = inquiryType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`enq-segment__btn${active ? ' is-active' : ''}`}
                      onClick={() => setInquiryType(item.id)}
                    >
                      {item.id}
                    </button>
                  );
                })}
              </div>

              {/* Spices Multi-Select */}
              <div className="enq-group">
                <div className="enq-group__head">
                  <span className="enq-label">Spices</span>
                  <button
                    type="button"
                    className="enq-text-action"
                    onClick={toggleAllSpices}
                  >
                    {allSelected ? 'Reset' : 'Select all'}
                  </button>
                </div>
                <div className="enq-chips" role="group" aria-label="Select spices">
                  {FLAVORS.map((flavor) => {
                    const active = selectedSpices.includes(flavor.name);
                    return (
                      <button
                        key={flavor.id}
                        type="button"
                        aria-pressed={active}
                        className={`enq-chip${active ? ' is-active' : ''}`}
                        onClick={() => toggleSpice(flavor.name)}
                      >
                        {active && (
                          <svg
                            className="enq-chip__check"
                            viewBox="0 0 12 12"
                            aria-hidden="true"
                          >
                            <path
                              d="M2.2 6.3 4.8 8.9 9.8 3.3"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                        <span>{flavor.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format Underline Toggles */}
              <div className="enq-group">
                <span className="enq-label">Format</span>
                <div
                  className="enq-format-tabs"
                  role="group"
                  aria-label="Preferred format"
                >
                  {FORMAT_OPTIONS.map((fmt) => {
                    const active = selectedFormats.includes(fmt);
                    return (
                      <button
                        key={fmt}
                        type="button"
                        aria-pressed={active}
                        className={`enq-format-tab${active ? ' is-active' : ''}`}
                        onClick={() => toggleFormat(fmt)}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean US Contact Fields */}
              <div className="enq-fields">
                <div className="enq-field">
                  <label htmlFor="enq-name">Full name</label>
                  <input
                    id="enq-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Jamie Patel"
                  />
                </div>
                <div className="enq-field">
                  <label htmlFor="enq-email">Work email</label>
                  <input
                    id="enq-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="jamie@hearthandsalt.com"
                  />
                </div>
                <div className="enq-field">
                  <label htmlFor="enq-company">Company</label>
                  <input
                    id="enq-company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    placeholder="Hearth & Salt Provisions"
                  />
                </div>
                <div className="enq-field">
                  <label htmlFor="enq-location">US city &amp; state</label>
                  <input
                    id="enq-location"
                    name="location"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Brooklyn, NY"
                  />
                </div>
              </div>

              {showSpecs ? (
                <div className="enq-specs">
                  <div className="enq-field">
                    <label htmlFor="enq-volume">Estimated volume</label>
                    <input
                      id="enq-volume"
                      name="volume"
                      type="text"
                      placeholder="e.g., 50 lb trial, 500 lb, or full pallet"
                    />
                  </div>
                  <div className="enq-field">
                    <label htmlFor="enq-msg">Notes or specs</label>
                    <textarea
                      id="enq-msg"
                      name="message"
                      rows={2}
                      placeholder="Mesh size, pouch style, target launch window"
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="enq-expand"
                  onClick={() => setShowSpecs(true)}
                >
                  + Add volume or specs (optional)
                </button>
              )}

              {errorMsg && (
                <p className="enquire-error" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="enq-footer-bar">
                <button
                  type="submit"
                  className="enq-submit"
                  disabled={submitting}
                >
                  <span>{submitting ? 'Sending…' : activeCta}</span>
                  {!submitting && <span className="enq-submit__arrow" aria-hidden="true">&rarr;</span>}
                </button>
                <span className="enq-sla">Replies in 1 business day &middot; EST</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
