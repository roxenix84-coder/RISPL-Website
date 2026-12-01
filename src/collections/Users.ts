import type { CollectionConfig } from 'payload'

/**
 * Four roles from the stage-3 role matrix (data-consent-roles Tab F).
 * No visitor accounts: only staff sign in.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email' },
  auth: true,
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Editor', value: 'editor' },
        { label: 'Reviewer', value: 'reviewer' },
        { label: 'Legal approver', value: 'legal' },
        { label: 'Admin', value: 'admin' },
      ],
    },
  ],
}
