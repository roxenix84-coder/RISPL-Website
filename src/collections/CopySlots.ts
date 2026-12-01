import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin, isStaff } from '../access'

const STATUS = ['Final draft (agency)', 'Draft: RISPL to check', 'Lawyer to approve', 'RISPL to supply', 'Pattern, filled per item', 'Media to come']
const GO_LIVE = ['Shown as written', 'Shown with safe wording', 'Hidden']
const KINDS = ['copy', 'legal', 'client-owned', 'template', 'fact-row', 'state-summary', 'in-short', 'state-sources', 'media', 'fact-note']

/**
 * One row per line of copy on the site (781 at v0.9). Slot rule: slots come only from the copy deck.
 * Editors change wording; only an admin creates or deletes a slot, and a slot id never changes.
 */
export const CopySlots: CollectionConfig = {
  slug: 'copy-slots',
  admin: { useAsTitle: 'lineId', defaultColumns: ['lineId', 'page', 'element', 'status', 'onGoLiveDay'], group: 'Content' },
  access: { read: isStaff, create: isAdmin, delete: isAdmin, update: isEditorOrAdmin },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc, operation }) => {
        if (!data) return data
        if (operation === 'update' && originalDoc && data.lineId && data.lineId !== originalDoc.lineId) {
          throw new Error('A slot id cannot be changed.')
        }
        if (typeof data.copy === 'string') {
          data.characters = data.copy.length
          const max = data.maxCharacters ?? originalDoc?.maxCharacters
          if (max && data.copy.length > max) throw new Error(`This line is ${data.copy.length} characters; the limit is ${max}.`)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'lineId', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
    { name: 'pageId', type: 'text', required: true, index: true, admin: { readOnly: true } },
    { name: 'page', type: 'text', required: true, admin: { readOnly: true } },
    { name: 'sectionId', type: 'text', admin: { readOnly: true, description: 'Empty for Site-wide, Messages and States, which have no sections.' } },
    { name: 'section', type: 'text', admin: { readOnly: true } },
    { name: 'element', type: 'text', required: true, admin: { readOnly: true } },
    { name: 'kind', type: 'select', options: KINDS, required: true, admin: { readOnly: true } },
    { name: 'copy', type: 'textarea', required: true },
    { name: 'characters', type: 'number', admin: { readOnly: true } },
    { name: 'maxCharacters', type: 'number', admin: { readOnly: true } },
    { name: 'status', type: 'select', options: STATUS, required: true, index: true },
    { name: 'onGoLiveDay', type: 'select', options: GO_LIVE, required: true },
    { name: 'goLiveText', type: 'textarea', admin: { description: 'What shows on go-live day when this line is not ready.' } },
  ],
}
