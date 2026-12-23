export interface TradeEnquiryPayload {
  name: string;
  company: string;
  email: string;
  spices: string[];
  formats: string[];
  quantity: string;
  destination: string;
  message: string;
  timestamp: string;
}

export interface TradeEnquiryResult {
  ok: boolean;
  mode: 'live' | 'preview';
  referenceId: string;
  error?: string;
}

function makeReferenceId(): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `MSQ-${stamp}-${rand}`;
}

/**
 * Submit a B2B trade enquiry to PUBLIC_ENQUIRY_ENDPOINT (Web3Forms, Formspree, or custom API),
 * or return a clean preview confirmation with Reference ID when no endpoint env var is set.
 */
export async function submitEnquiry(
  payload: TradeEnquiryPayload,
): Promise<TradeEnquiryResult> {
  const referenceId = makeReferenceId();
  const endpoint = import.meta.env.PUBLIC_ENQUIRY_ENDPOINT?.trim();

  if (!endpoint) {
    // Graceful local preview mode so buyers & stakeholders can test the full workflow
    await new Promise((resolve) => setTimeout(resolve, 350));
    return {
      ok: true,
      mode: 'preview',
      referenceId,
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        referenceId,
        ...payload,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        mode: 'live',
        referenceId,
        error: `Request failed (${response.status}). Please email export@masaliqspices.com directly.`,
      };
    }

    return {
      ok: true,
      mode: 'live',
      referenceId,
    };
  } catch {
    return {
      ok: false,
      mode: 'live',
      referenceId,
      error: 'Network error while submitting. Please email export@masaliqspices.com directly.',
    };
  }
}
