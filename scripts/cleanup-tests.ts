/** Go-live clean-up: deletes every enquiry marked as a test. Run once before the public switch: npm run db:cleanup-tests:yes */
import { purgeExpiredSubmissions, purgeTestEnquiries } from '../src/lib/jobs/retention'

if (process.env.CLEANUP_CONFIRM !== 'yes') {
  console.log('Dry stop. This deletes ALL test enquiries. Run npm run db:cleanup-tests:yes to do it.')
  process.exit(0)
}
console.log('submissions purged:', await purgeExpiredSubmissions(new Date(Date.now() + 365 * 86400000)))
console.log('test enquiries deleted:', await purgeTestEnquiries())
process.exit(0)
