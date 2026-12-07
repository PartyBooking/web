// Signup from the coming-soon page.
//
// The app's own /api/send-email deliberately won't do this job: it was an open
// relay on the verified domain once, and is now locked to venue staff and to
// people already attached to a booking. A public marketing form fits none of
// those, so it gets its own endpoint here.
//
// No dependencies on purpose — this repo is plain static HTML with no
// package.json, and Resend's REST API is one fetch.
//
// Needs RESEND_API_KEY on the `web` Vercel project.

const TO = 'james@ravecreative.co.uk';
// targetbooker.com is the only domain verified with Resend.
const FROM = 'TargetBooker site <bookings@targetbooker.com>';

const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, max);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Deliberately loose. Bouncing a real person over a clever address is worse
// than letting a junk one through — the honeypot catches the bots.
const looksLikeEmail = v => /^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(v);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // Honeypot: a field hidden from people, irresistible to bots. Answer 200 so
  // whatever filled it in has no signal to tune against.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const email = clean(body.email, 160).toLowerCase();
  if (!looksLikeEmail(email)) return res.status(400).json({ error: 'Please check that email address.' });

  const venue = clean(body.venue, 120);
  const note  = clean(body.note, 1200);

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Say so plainly rather than pretending it sent — the page falls back to
    // a mailto so the enquiry still reaches someone.
    console.error('notify: RESEND_API_KEY is not set on this project');
    return res.status(503).json({ error: 'Signup is not wired up yet.' });
  }

  const rows = [
    ['Email', email],
    ['Venue', venue || '—'],
    ['Note', note || '—'],
    ['Sent', new Date().toUTCString()],
  ];

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#111">
      <h2 style="margin:0 0 14px;font-size:18px">Someone's interested in TargetBooker</h2>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse">
        ${rows.map(([k, v]) => `
          <tr>
            <td style="padding:6px 16px 6px 0;color:#666;vertical-align:top;white-space:nowrap">${esc(k)}</td>
            <td style="padding:6px 0;vertical-align:top"><strong>${esc(v)}</strong></td>
          </tr>`).join('')}
      </table>
      <p style="margin:18px 0 0;color:#666;font-size:13px">
        From the coming-soon page at targetbooker.com. Reply straight to this email to answer them.
      </p>
    </div>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,          // hitting Reply answers the enquirer
        subject: `TargetBooker interest — ${venue || email}`,
        html,
      }),
    });
    if (!r.ok) {
      console.error('notify: resend returned', r.status, await r.text().catch(() => ''));
      return res.status(502).json({ error: 'Could not send that just now.' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('notify: send failed', err && err.message);
    return res.status(502).json({ error: 'Could not send that just now.' });
  }
};
