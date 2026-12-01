import type { Access, FieldAccess } from 'payload'

export type Role = 'editor' | 'reviewer' | 'legal' | 'admin'

const roleOf = (user: unknown): Role | undefined => (user as { role?: Role } | null)?.role

export const hasRole =
  (...roles: Role[]): Access =>
  ({ req: { user } }) => {
    const r = roleOf(user)
    return r ? roles.includes(r) : false
  }

export const hasRoleField =
  (...roles: Role[]): FieldAccess =>
  ({ req: { user } }) => {
    const r = roleOf(user)
    return r ? roles.includes(r) : false
  }

export const isAdmin = hasRole('admin')
export const isStaff = hasRole('editor', 'reviewer', 'legal', 'admin')
export const isEditorOrAdmin = hasRole('editor', 'admin')
export const userRole = roleOf
