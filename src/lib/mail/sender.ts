/** Sender (sender.net) API client. Used for newsletter subscribers (F-05) and test sends. Token stays server-side. */
const API = 'https://api.sender.net/v2'

const headers = () => {
  const token = process.env.SENDER_API_TOKEN
  if (!token) throw new Error('SENDER_API_TOKEN is not set.')
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' }
}

export async function addSubscriber(email: string, groupIds: string[] = []) {
  const res = await fetch(`${API}/subscribers`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email, groups: groupIds.length ? groupIds : undefined }),
  })
  if (!res.ok) throw new Error(`Sender responded ${res.status}`)
  return res.json()
}

/** Transactional mail through Sender. Never put personal data in anything sent to staff. */
export async function sendMail(to: string, subject: string, html: string) {
  const res = await fetch(`${API}/message/send`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ from: { email: process.env.SENDER_FROM_EMAIL, name: 'RISPL website' }, to: { email: to }, subject, html }),
  })
  if (!res.ok) throw new Error(`Sender responded ${res.status}`)
  return res.json()
}

/** Alert to staff. Carries only kind, State and size, never personal data (Stage 3 rule). */
export async function sendAlert(to: string, alert: { kind: string; state?: string; size?: string }) {
  return sendMail(
    to,
    `New ${alert.kind} enquiry`,
    `<p>New ${alert.kind} enquiry. State: ${alert.state ?? 'n/a'}. Size: ${alert.size ?? 'n/a'}. Open the admin to view it.</p>`,
  )
}
