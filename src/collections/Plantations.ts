import type { CollectionConfig } from 'payload'
import { hasRole, hasRoleField, isStaff } from '../access'

/**
 * Proof family. State and planting year only on the public side: never a village,
 * survey number or map pin (theft risk, DR-016). Published only with consent.
 */
export const Plantations: CollectionConfig = {
  slug: 'plantations',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'state', 'yearPlanted', 'consentStatus'] },
  access: {
    read: ({ req: { user } }) => (user ? true : { consentStatus: { equals: 'published' } }),
    create: hasRole('editor', 'admin'),
    update: isStaff,
    delete: hasRole('admin'),
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const prev = originalDoc?.consentStatus
        if (data?.consentStatus === 'published' && !['consented', 'published'].includes(prev)) {
          throw new Error('A plantation is published only after the owner consent is recorded (state: consented).')
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'state', type: 'text', required: true },
    { name: 'yearPlanted', type: 'number', required: true, admin: { description: 'From the planting record' } },
    {
      name: 'district',
      type: 'text',
      access: { read: hasRoleField('editor', 'reviewer', 'admin') },
      admin: { description: 'Internal only. Never shown on the public page.' },
    },
    { name: 'areaAcres', type: 'number' },
    { name: 'landKind', type: 'text' },
    { name: 'clientKind', type: 'text' },
    { name: 'whatWeDid', type: 'textarea' },
    { name: 'treesNote', type: 'text' },
    { name: 'statusNote', type: 'textarea', admin: { description: 'Plain facts. No money figures.' } },
    { name: 'story', type: 'textarea', admin: { description: 'Owner-approved' } },
    {
      name: 'consentStatus',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Consent pending', value: 'consent_pending' },
        { label: 'Consented', value: 'consented' },
        { label: 'Published', value: 'published' },
        { label: 'Consent withdrawn', value: 'consent_withdrawn' },
        { label: 'Removed (410)', value: 'removed' },
      ],
    },
    { name: 'consentEvidence', type: 'textarea', access: { read: hasRoleField('editor', 'reviewer', 'admin') }, admin: { description: "Where the owner's written consent (naming this website) is kept" } },
    {
      name: 'photos',
      type: 'array',
      fields: [
        { name: 'caption', type: 'text', required: true },
        { name: 'takenOn', type: 'date', required: true },
        { name: 'altText', type: 'text', required: true },
      ],
    },
  ],
}
