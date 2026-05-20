export function isAuthorized(
  role: string,
  allowedRoles: string[]
) {
  return allowedRoles.includes(role)
}