export function omitPassword(user) {
    const { password: _, ...safe } = user;
    return safe;
}
