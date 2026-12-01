import type { CollectionConfig } from 'payload'
import { hasRole, isStaff } from '../access'

/** Reading family: Journal articles and guides. No claim or figure without a source and CEO review. */
export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'kind', 'status', 'publishedAt'] },
  access: {
    read: ({ req: { user } }) => (user ? true : { status: { in: ['published', 'corrected'] } }),
    create: hasRole('editor', 'admin'),
    update: isStaff,
    delete: hasRole('admin'),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'kind', type: 'select', required: true, defaultValue: 'article', options: [{ label: 'Article', value: 'article' }, { label: 'Guide', value: 'guide' }] },
    { name: 'topic', type: 'text', required: true, admin: { description: 'One topic from the fixed list (to be supplied from the stage-3 content model)' } },
    { name: 'author', type: 'text', required: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'body', type: 'richText' },
    {
      name: 'sources',
      type: 'array',
      admin: { description: 'Sources block. No figure without a sourced fact.' },
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'url', type: 'text' },
        { name: 'year', type: 'number' },
      ],
    },
    { name: 'containsClaim', type: 'checkbox', defaultValue: false, admin: { description: 'If ticked, CEO or a founder must review before publishing' } },
    { name: 'claimsReviewedBy', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'In review', value: 'in_review' },
        { label: 'Published', value: 'published' },
        { label: 'Corrected with notice', value: 'corrected' },
      ],
    },
    { name: 'publishedAt', type: 'date' },
  ],
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (['published', 'corrected'].includes(data?.status) && data?.containsClaim && !data?.claimsReviewedBy) {
          throw new Error('An article with a claim needs a recorded CEO or founder review before it is published.')
        }
        return data
      },
    ],
  },
}
