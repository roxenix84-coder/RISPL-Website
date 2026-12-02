import type { CollectionConfig } from 'payload'
import { hasRole } from '../access'

/**
 * Short-lived submission row: double-save key, spam flag, daily-keyed IP hash.
 * Purged by the daily job (24 hours). System only: no staff UI beyond admin.
 */
export const Submissions: CollectionConfig = {
  slug: 'submissions',
  admin: { hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin' },
  access: { create: hasRole('admin'), read: hasRole('admin'), update: hasRole('admin'), delete: hasRole('admin') },
  fields: [
    { name: 'reviewToken', type: 'text', required: true, unique: true, index: true, admin: { description: 'One save per token' } },
    { name: 'ipHash', type: 'text', index: true, admin: { description: 'Hash with a key changed daily; never the raw address' } },
    { name: 'spam', type: 'checkbox', defaultValue: false },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
}
