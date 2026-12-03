/** Up-to-two-letter initials for a user, falling back to the email. */
export function getInitials(
    name?: string | null,
    email?: string | null,
): string {
    if (name) {
        const initials = name
            .trim()
            .split(/\s+/)
            .map((part) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
        if (initials) return initials;
    }
    if (email) return email.slice(0, 2).toUpperCase();
    return '??';
}
