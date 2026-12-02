import type { CollectionConfig } from 'payload'
import { hasRole, isStaff, hasRoleField } from '../access'

/**
 * The enquiry log (Fig. 01): one row per request, a consent record per channel.
 * Forms F-01..F-05 write here through a server Route Handler with overrideAccess;
 * the public never gets API access. Delete only on a recorded request (admin).
 */
export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  admin: { useAsTitle: 'name', defaultColumns: ['kind', 'name', 'state', 'createdAt', 'qualified'] },
  access: {
    create: hasRole('admin', 'editor'),
    read: isStaff,
    update: hasRole('editor', 'admin'),
    delete: hasRole('admin'),
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'F-01 Land assessment request', value: 'F-01' },
        { label: 'F-02 Consultation booking', value: 'F-02' },
        { label: 'F-03 Contact message', value: 'F-03' },
        { label: 'F-04 Programme seat', value: 'F-04' },
        { label: 'F-05 Newsletter sign-up', value: 'F-05' },
      ],
    },
    { name: 'reference', type: 'text', unique: true, index: true, admin: { readOnly: true, description: 'Opaque reference shown to the visitor, unrelated to the row id' } },
    { name: 'details', type: 'json', admin: { description: 'Form answers with no column of their own (water, current use, who decides, meeting times, programme)' } },
    { name: 'name', type: 'text' },
    { name: 'phone', type: 'text' },
    { name: 'email', type: 'email' },
    { name: 'state', type: 'text' },
    { name: 'district', type: 'text' },
    { name: 'acres', type: 'number' },
    { name: 'landKind', type: 'text' },
    { name: 'topic', type: 'text' },
    { name: 'message', type: 'textarea' },
    { name: 'howHeard', type: 'text', admin: { description: 'Optional; feeds success measure S4' } },
    { name: 'enteredBy', type: 'text', admin: { description: 'Set when staff log a phone or WhatsApp enquiry by hand' } },
    {
      name: 'qualified',
      type: 'select',
      defaultValue: 'unknown',
      options: [
        { label: 'Yes (10+ acres or an institution)', value: 'yes' },
        { label: 'No', value: 'no' },
        { label: 'Not known yet', value: 'unknown' },
      ],
      admin: { description: 'S1 counts only qualified enquiries' },
    },
    {
      name: 'isTest',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      access: { update: hasRoleField('admin', 'editor') },
      admin: { description: 'Test rows are deleted by the go-live clean-up script' },
    },
    {
      name: 'consents',
      type: 'array',
      admin: { description: 'One row per channel. Each box unticked by default; any one channel is enough to send a request.' },
      fields: [
        {
          name: 'channel',
          type: 'select',
          required: true,
          options: [
            { label: 'CN-01 Phone call', value: 'CN-01' },
            { label: 'CN-02 WhatsApp', value: 'CN-02' },
            { label: 'CN-03 SMS', value: 'CN-03' },
            { label: 'CN-04 Email', value: 'CN-04' },
            { label: 'CN-05 Newsletter', value: 'CN-05' },
            { label: 'CN-06 Analytics', value: 'CN-06' },
          ],
        },
        { name: 'wordingVersion', type: 'text', required: true },
        { name: 'noticeVersion', type: 'text', required: true },
        { name: 'givenAt', type: 'date', required: true },
        { name: 'givenVia', type: 'text', admin: { description: 'e.g. form tick, "spoken, by phone, date"' } },
        { name: 'withdrawnAt', type: 'date' },
        { name: 'withdrawnRoute', type: 'text' },
        { name: 'withdrawnRecordedBy', type: 'text' },
      ],
    },
  ],
}
