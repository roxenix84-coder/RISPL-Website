import { addSubscriber, sendAlert } from '../src/lib/mail/sender'

async function main() {
  const to = process.env.ALERT_EMAIL
  if (!to) throw new Error('Set ALERT_EMAIL.')
  console.log('Alert:', JSON.stringify(await sendAlert(to, { kind: 'test', state: 'Karnataka', size: 'small' })))
  if (process.env.SENDER_TEST_SUBSCRIBER) {
    console.log('Subscriber:', JSON.stringify(await addSubscriber(process.env.SENDER_TEST_SUBSCRIBER, process.env.SENDER_GROUP_ID ? [process.env.SENDER_GROUP_ID] : [])))
  }
}
main().catch((e) => { console.error(e.message); process.exit(1) })
