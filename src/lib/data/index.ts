import config from '@payload-config'
import { getPayload } from 'payload'

import type { Approved } from '../switches'
import * as sw from '../switches'

/** The one place the app talks to the CMS and database. Components never import payload directly. */
export const getCMS = () => getPayload({ config })

/** All current (non-withdrawn) approval item ids, for the go-live switches. */
export async function getApprovedItems(): Promise<Approved> {
  const payload = await getCMS()
  const res = await payload.find({
    collection: 'legal-approvals',
    where: { withdrawn: { not_equals: true } },
    limit: 1000,
    depth: 0,
    pagination: false,
  })
  return new Set(res.docs.map((d) => String((d as { itemId?: string }).itemId)))
}

export async function getSwitches() {
  const approved = await getApprovedItems()
  return {
    forms: {
      'F-01': sw.formOn('F-01', approved),
      'F-02': sw.formOn('F-02', approved),
      'F-03': sw.formOn('F-03', approved),
      'F-04': sw.formOn('F-04', approved),
      'F-05': sw.formOn('F-05', approved),
    },
    bannerAndAnalytics: sw.bannerAndAnalyticsOn(approved),
    privacyPage: sw.privacyPage(approved),
    developersPage: sw.developersPageOn(approved),
  }
}

export async function getLiveStatePages() {
  const payload = await getCMS()
  return payload.find({
    collection: 'state-pages',
    where: { status: { in: ['lawyer_to_confirm', 'lawyer_confirmed'] } },
    depth: 0,
    limit: 50,
  })
}
