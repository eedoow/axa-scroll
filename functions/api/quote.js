const MAX_BODY_BYTES = 32_768;
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const EMAIL_RE =
  /^[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]+@[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]+\.[^\s@<>()[\]\\,;:"\u0000-\u001F\u007F]{2,}$/;

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function sanitizeLine(raw, maxLen) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultiline(raw, maxLen) {
  return String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function parsePositiveNumber(raw, max = 1_000_000) {
  const cleaned = sanitizeLine(raw, 20);
  if (cleaned === '') return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 1 || num > max) return Number.NaN;
  return Math.round(num * 100) / 100;
}

function formatBoolFlag(val) {
  return val ? 'Yes / Sì' : 'No';
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredBytes = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload too large.' }, 400);
    }
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: 'Unable to read request body.' }, 400);
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Payload too large.' }, 400);
  }

  let body;
  try {
    body = JSON.parse(rawText);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: 'Malformed quote payload.' }, 400);
  }

  // Silent discard when hidden honeypot field is populated
  const honeypot = sanitizeLine(body.website ?? body.company_url, 200);
  if (honeypot !== '') {
    return jsonResponse({ ok: true }, 200);
  }

  // Verify Cloudflare Turnstile token
  const turnstileToken = sanitizeLine(
    body['cf-turnstile-response'] ?? body.turnstileToken,
    4096
  );
  if (!turnstileToken) {
    return jsonResponse({ ok: false, error: 'Security verification required.' }, 400);
  }

  const secretKey = env?.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    return jsonResponse({ ok: false, error: 'Security configuration unavailable.' }, 500);
  }

  const formData = new URLSearchParams({
    secret: secretKey,
    response: turnstileToken,
  });
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) {
    formData.set('remoteip', clientIp);
  }

  let turnstileValid = false;
  try {
    const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    });
    const verifyJson = await verifyRes.json();
    turnstileValid = Boolean(verifyRes.ok && verifyJson?.success);
  } catch {
    return jsonResponse({ ok: false, error: 'Security verification failed.' }, 500);
  }

  if (!turnstileValid) {
    return jsonResponse({ ok: false, error: 'Invalid or expired security challenge.' }, 400);
  }

  // Validate and sanitize quote fields
  const lang = body.lang === 'en' ? 'EN' : 'IT';
  const name = sanitizeLine(body.name, 120);
  const email = sanitizeLine(body.email, 160);
  const phone = sanitizeLine(body.phone, 32);
  const origin = sanitizeLine(body.pickup ?? body.origin, 120);
  const destination = sanitizeLine(body.delivery ?? body.destination, 120);
  const indicativeDate = sanitizeLine(body.date, 32);
  const notes = sanitizeMultiline(body.notes, 1000);
  const gdprAccepted = body.gdpr === true;

  if (name.length < 2) {
    return jsonResponse({ ok: false, error: 'Name / company is required.' }, 400);
  }
  if (!EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'Valid email address is required.' }, 400);
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 6 || phoneDigits.length > 18) {
    return jsonResponse({ ok: false, error: 'Valid phone number is required.' }, 400);
  }
  if (origin.length < 2 || destination.length < 2) {
    return jsonResponse({ ok: false, error: 'Origin and destination are required.' }, 400);
  }
  if (!gdprAccepted) {
    return jsonResponse({ ok: false, error: 'Privacy consent is required.' }, 400);
  }

  const weight = parsePositiveNumber(body.weight);
  const packages = parsePositiveNumber(body.pallets ?? body.packages, 100_000);
  if (Number.isNaN(weight) || Number.isNaN(packages)) {
    return jsonResponse({ ok: false, error: 'Invalid numeric cargo details.' }, 400);
  }

  const dimensions = sanitizeLine(body.dimensions, 80);
  const tailgate = Boolean(body.equip_tail_lift ?? body.tailgate);
  const ztl = Boolean(body.equip_ztl ?? body.ztl);
  const declaredValue = Boolean(body.equip_declared_value ?? body.declaredValue);
  const temperatureControlled = Boolean(body.equip_refrigerated ?? body.temperatureControlled);
  const fragile = Boolean(body.equip_fragile ?? body.fragile);

  const now = new Date();
  const timestampUtc = now.toISOString();
  const timestampRome = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(now);

  const textBody = [
    'AXA TRASPORTI S.R.L. — NUOVA RICHIESTA PREVENTIVO',
    '=================================================',
    `Lingua / Language: ${lang}`,
    `Data / Timestamp (Europe/Rome): ${timestampRome} (${timestampUtc})`,
    '',
    'CONTATTO / CONTACT',
    '------------------',
    `Nome / Ragione sociale: ${name}`,
    `Email: ${email}`,
    `Telefono: ${phone}`,
    '',
    'TRATTA E DATE / ROUTE & SCHEDULE',
    '--------------------------------',
    `Ritiro / Origin: ${origin}`,
    `Consegna / Destination: ${destination}`,
    `Data indicativa: ${indicativeDate || 'Non specificata'}`,
    '',
    'DETTAGLI CARICO / CARGO DETAILS',
    '-------------------------------',
    `Peso stimato (kg): ${weight !== null ? weight : 'Non specificato'}`,
    `Numero pallet / colli: ${packages !== null ? packages : 'Non specificato'}`,
    `Dimensioni indicative: ${dimensions || 'Non specificate'}`,
    `Sponda idraulica (3,5t): ${formatBoolFlag(tailgate)}`,
    `Accesso ZTL / scarico complesso: ${formatBoolFlag(ztl)}`,
    `Copertura valore dichiarato: ${formatBoolFlag(declaredValue)}`,
    `Temperatura controllata: ${formatBoolFlag(temperatureControlled)}`,
    `Merce fragile: ${formatBoolFlag(fragile)}`,
    '',
    'NOTE / NOTES',
    '------------',
    notes || 'Nessuna nota aggiuntiva.',
    '',
    `Consenso GDPR: Accettato`,
  ].join('\n');

  if (!env?.QUOTE_MAILER || typeof env.QUOTE_MAILER.send !== 'function') {
    return jsonResponse({ ok: false, error: 'Email mailer binding is not configured.' }, 500);
  }

  const destinationEmail = sanitizeLine(
    env.QUOTE_TO_EMAIL || 'preventivi@axa-trasporti.com',
    160
  );
  const senderEmail = sanitizeLine(
    env.QUOTE_FROM_EMAIL || 'noreply@axa-trasporti.com',
    160
  );

  try {
    await env.QUOTE_MAILER.send({
      from: { email: senderEmail, name: 'AXA Trasporti Website' },
      to: destinationEmail,
      replyTo: { email, name },
      subject: `[AXA Preventivo · ${lang}] ${name} (${origin} -> ${destination})`,
      text: textBody,
    });
  } catch {
    return jsonResponse({ ok: false, error: 'Unable to dispatch quote email.' }, 500);
  }

  return jsonResponse({ ok: true }, 200);
}

export async function onRequest(context) {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  }
  return jsonResponse(
    { ok: false, error: 'Method Not Allowed' },
    405,
    { Allow: 'POST' }
  );
}
