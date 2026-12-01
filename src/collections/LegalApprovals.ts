import type { CollectionConfig } from 'payload'
import { hasRole, isStaff } from '../access'

/**
 * SW-1: the lawyer's (or owner's) written approval of one item and its wording hash.
 * Only our admin records these, from the approver's own writing. Nothing is
 * "lawyer confirmed" without a record here (RU-21).
 */
export const LegalApprovals: CollectionConfig = {
  slug: 'legal-approvals',
  admin: { useAsTitle: 'itemId', defaultColumns: ['itemId', 'route', 'approvedBy', 'approvedAt'] },
  access: {
    read: isStaff,
    create: hasRole('admin'),
    update: hasRole('admin'),
    delete: hasRole('admin'),
  },
  fields: [
    { name: 'itemId', type: 'text', required: true, unique: true, admin: { description: 'e.g. privacy-notice, consent-CN-06, notice-F-01, state-KA' } },
    {
      name: 'route',
      type: 'select',
      required: true,
      options: [
        { label: 'Lawyer', value: 'lawyer' },
        { label: 'RISPL', value: 'rispl' },
        { label: 'Named owner', value: 'owner' },
        { label: 'Agency (Neil Aher)', value: 'agency' },
      ],
    },
    { name: 'wordingHash', type: 'text', required: true, admin: { description: 'Version + 12 hex of SHA-256 over the wording as published' } },
    { name: 'approvedBy', type: 'text', required: true },
    { name: 'approvedAt', type: 'date', required: true },
    { name: 'evidence', type: 'textarea', required: true, admin: { description: "Where the approver's written approval is kept (email, doc link)" } },
    { name: 'withdrawn', type: 'checkbox', defaultValue: false },
  ],
}
