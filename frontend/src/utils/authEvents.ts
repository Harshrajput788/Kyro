export const AUTH_SESSION_EXPIRED = "kyro:session-expired";

export function emitSessionExpired() {
    window.dispatchEvent(
        new Event(AUTH_SESSION_EXPIRED)
    );
}