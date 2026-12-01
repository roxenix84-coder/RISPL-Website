/**
 * SW-0: environment gate mode.
 * Production refuses to start with gates off (Internal Book C, section 04).
 * Later switches SW-1..SW-9 are computed from recorded approvals, never set by hand.
 */
export function assertGates(): void {
  const env = process.env.SITE_ENV ?? 'staging'
  if (env === 'production' && process.env.SITE_GATES !== 'on') {
    throw new Error('SW-0: production refuses to start with SITE_GATES off. Set SITE_GATES=on.')
  }
}
