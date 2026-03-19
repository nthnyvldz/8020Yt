// Serverless proxy to forward a submission to the configured n8n webhook.
// This file is intended for deployment on Vercel (or any Node serverless environment).

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).setHeader('Allow', 'POST').end()

  const webhook = process.env.N8N_WEBHOOK_URL
  if (!webhook) return res.status(500).json({ error: 'N8N_WEBHOOK_URL not configured on server' })

  try {
    const body = req.body || {}
    // forward body to n8n webhook
    const r = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const text = await r.text()
    if (!r.ok) {
      // pass through minimal error
      return res.status(502).json({ error: 'Upstream webhook returned error' })
    }

    // Do NOT return the upstream body to the client for security/privacy.
    return res.status(200).json({ ok: true })
  } catch (err) {
    return res.status(500).json({ error: String(err) })
  }
}
