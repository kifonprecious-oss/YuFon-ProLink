const crypto = require('crypto');

let cachedToken = null;
let tokenExpiresAt = 0;

async function getFlutterwaveToken() {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  const tokenUrl =
    process.env.FLW_TOKEN_URL ||
    'https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token';

  const body = new URLSearchParams({
    client_id: process.env.FLW_CLIENT_ID || '',
    client_secret: process.env.FLW_CLIENT_SECRET || '',
    grant_type: 'client_credentials'
  });

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Flutterwave OAuth failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = now + Number(data.expires_in || 600) * 1000;
  return cachedToken;
}

async function flwRequest(path, options = {}) {
  const token = await getFlutterwaveToken();
  const baseUrl = (process.env.FLW_BASE_URL || 'https://f4bexperience.flutterwave.com').replace(/\/$/, '');

  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Flutterwave API error (${res.status})`);
  }
  return data;
}

function normalizeCmPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('237')) return digits;
  if (digits.length === 9) return `237${digits}`;
  return digits;
}

function verifyFlutterwaveWebhook(rawBodyBuffer, signatureHeader) {
  const secret = process.env.FLW_WEBHOOK_SECRET;
  if (!secret || !signatureHeader || !rawBodyBuffer) return false;
  const hash = crypto.createHmac('sha256', secret).update(rawBodyBuffer).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(String(signatureHeader)));
}

module.exports = {
  getFlutterwaveToken,
  flwRequest,
  normalizeCmPhone,
  verifyFlutterwaveWebhook
};