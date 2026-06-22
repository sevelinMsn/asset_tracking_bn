export function omitPassword<T extends { password?: string }>(user: T) {
  const { password: _, ...safe } = user;
  return safe;
}
