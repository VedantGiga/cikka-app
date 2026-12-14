export interface PincodeLookupResult {
  valid: boolean;
  city?: string;
  state?: string;
  message?: string;
}

const PINCODE_CACHE = new Map<string, PincodeLookupResult>();

/**
 * Looks up City (District) and State for an Indian 6-digit PIN code
 * using the India Post Postal PIN Code API (https://api.postalpincode.in/pincode/{PINCODE}).
 */
export async function lookupPincode(
  rawPincode: string,
  externalSignal?: AbortSignal
): Promise<PincodeLookupResult> {
  const cleanPin = String(rawPincode || '').replace(/\D/g, '').slice(0, 6);
  if (cleanPin.length !== 6) {
    return { valid: false, message: 'Enter a valid 6-digit pincode.' };
  }

  const cached = PINCODE_CACHE.get(cleanPin);
  if (cached) {
    return cached;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new Error('Aborted');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!res.ok) {
      return { valid: false, message: 'Unable to fetch pincode details. Please try again.' };
    }

    const payload = await res.json();
    const first = Array.isArray(payload) ? payload[0] : payload;
    const offices = Array.isArray(first?.PostOffice) ? first.PostOffice : [];

    if (first?.Status === 'Success' && offices.length > 0) {
      const district = String(offices[0]?.District || '').trim();
      const state = String(offices[0]?.State || '').trim();
      if (district || state) {
        const result: PincodeLookupResult = {
          valid: true,
          city: district,
          state,
        };
        PINCODE_CACHE.set(cleanPin, result);
        return result;
      }
    }

    const notFound: PincodeLookupResult = {
      valid: false,
      message: 'Pincode not found. Please enter a valid 6-digit pincode.',
    };
    PINCODE_CACHE.set(cleanPin, notFound);
    return notFound;
  } catch (err: any) {
    if (err?.name === 'AbortError' || externalSignal?.aborted) {
      throw err;
    }
    return {
      valid: false,
      message: 'Could not verify pincode. Please try again.',
    };
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
