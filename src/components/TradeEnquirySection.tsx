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
      <div className="trade-container enquire-split">
        {/* Left Editorial Column */}
        <div className="enquire-editorial">
          <p className="trade-eyebrow">Private Trade Desk</p>
          <h2 id="enquire-heading" className="enquire-title">
            Begin a Direct Supply Conversation
          </h2>
          <p className="enquire-lead">
            From evaluation samples to container lots — select your spices, share two details, and our Kerala export desk responds within 24 hours.
          </p>

          <dl className="enquire-notes">
            <div>
              <dt>Origin</dt>
              <dd>Direct partner estates across Kerala &amp; Malabar</dd>
            </div>
            <div>
              <dt>Formats</dt>
              <dd>Whole raw, custom-mesh cold-ground &amp; private label</dd>
            </div>
            <div>
              <dt>Export Desk</dt>
              <dd>
                <a href="mailto:export@masaliqspices.com">
                  export@masaliqspices.com
                </a>
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Minimal Open Form Column (NO boxy cards) */}
        <div className="enquire-panel">
          {summary ? (
            <div className="enquire-receipt" role="status" aria-live="polite">
              <span className="enquire-receipt__mark" aria-hidden="true">&#10022;</span>
              <p className="enquire-confirm__eyebrow">Enquiry Logged</p>
              <h3 className="enquire-confirm__title">
                {summary.result.referenceId}
              </h3>
              <p className="enquire-confirm__body">
                Thank you, {summary.name}. Expect tailored US landed pricing and sample options within 24 hours.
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
              <button
                type="button"
                className="btn-outline-gold"
                onClick={() => setSummary(null)}
              >
                New Enquiry
              </button>
            </div>
          ) : (
            <form className="enquire-form-clean" onSubmit={handleSubmit}>
              {/* 01 Select Spices */}
              <div className="enq-block">
                <p className="enq-step-label">
                  <span>01</span> Select Spices
                </p>
                <div className="enq-spice-list" role="group" aria-label="Select spices">
                  {FLAVORS.map((flavor) => {
                    const active = selectedSpices.includes(flavor.name);
                    return (
                      <button
                        key={flavor.id}
                        type="button"
                        aria-pressed={active}
                        className={`enq-spice-tag${active ? ' is-active' : ''}`}
                        onClick={() => toggleSpice(flavor.name)}
                      >
                        <span className="enq-spice-tag__dot" aria-hidden="true" />
                        <span>{flavor.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 02 Format */}
              <div className="enq-block">
                <p className="enq-step-label">
                  <span>02</span> Format
                </p>
                <div className="enq-format-row" role="group" aria-label="Preferred format">
                  {FORMAT_OPTIONS.map((fmt) => {
                    const active = selectedFormats.includes(fmt);
                    return (
                      <button
                        key={fmt}
                        type="button"
                        aria-pressed={active}
                        className={`enq-format-btn${active ? ' is-active' : ''}`}
                        onClick={() => toggleFormat(fmt)}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 03 Minimal Contact */}
              <div className="enq-block">
                <p className="enq-step-label">
                  <span>03</span> Your Details
                </p>
                <div className="enq-inputs-grid">
                  <div className="u-field">
                    <label htmlFor="enq-name">Name *</label>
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
                      placeholder="alex@company.com"
                    />
                  </div>
                  <div className="u-field u-field--span">
                    <label htmlFor="enq-company">Company or US City (Optional)</label>
                    <input
                      id="enq-company"
                      name="company"
                      type="text"
                      autoComplete="organization"
                      placeholder="e.g., Provision Co. · New York"
                    />
                  </div>
                </div>

                {showNote ? (
                  <div className="u-field enq-note-open">
                    <label htmlFor="enq-msg">Volume, Mesh Size or Notes</label>
                    <textarea
                      id="enq-msg"
                      name="message"
                      rows={2}
                      placeholder="e.g., 50 kg trial lot, 60-mesh powder, target timeline"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="enq-add-note"
                    onClick={() => setShowNote(true)}
                  >
                    + Add volume or custom specifications
                  </button>
                )}
              </div>

              {errorMsg && (
                <p className="enquire-error" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="enq-submit-bar">
                <button type="submit" className="btn-gold enq-submit-btn" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Request Private Quote →'}
                </button>
                <span className="enq-reply-time">Replies within 24 hours</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
