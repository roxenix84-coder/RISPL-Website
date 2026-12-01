import type { CollectionConfig } from 'payload'
import { hasRole, isStaff, userRole } from '../access'

/** Sandalwood law by State. Only a State with an official text gets a page. */
export const StatePages: CollectionConfig = {
  slug: 'state-pages',
  admin: { useAsTitle: 'state', defaultColumns: ['state', 'status', 'reviewBy'] },
  access: {
    read: () => true,
    create: hasRole('editor', 'admin'),
    update: isStaff,
    delete: hasRole('admin'),
  },
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        // RU-21: nothing is lawyer confirmed except through the legal/admin route with a SW-1 record.
        if (data?.status === 'lawyer_confirmed' && !['legal', 'admin'].includes(userRole(req.user) ?? '')) {
          throw new Error('Only the legal approver route can mark a State lawyer confirmed (RU-21).')
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'state',
      type: 'select',
      required: true,
      unique: true,
      options: ['Karnataka', 'Maharashtra', 'Tamil Nadu', 'Kerala', 'Andhra Pradesh', 'Telangana', 'Gujarat'].map((s) => ({ label: s, value: s })),
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'In review', value: 'in_review' },
        { label: 'Live: lawyer to confirm', value: 'lawyer_to_confirm' },
        { label: 'Lawyer confirmed', value: 'lawyer_confirmed' },
        { label: 'Withdrawn (with notice)', value: 'withdrawn' },
      ],
    },
    { name: 'inShort', type: 'richText', admin: { description: 'Held until the lawyer signs it' } },
    {
      name: 'facts',
      type: 'array',
      admin: { description: 'Every fact shows its source and the date we read it. No fact without a source.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'ourReading', type: 'textarea', required: true },
        { name: 'sourceTitle', type: 'text', required: true },
        { name: 'sourceUrl', type: 'text' },
        { name: 'dateRead', type: 'date', required: true },
        { name: 'sourceDate', type: 'date' },
      ],
    },
    { name: 'reviewBy', type: 'date', admin: { description: 'Source date + 12 months; flagged, never silently removed' } },
  ],
}
