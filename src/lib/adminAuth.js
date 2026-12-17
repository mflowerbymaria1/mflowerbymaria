/**
 * Verifies whether the incoming request carries a valid admin session cookie.
 * Matches the cookie issued by src/middleware.js on admin authentication.
 *
 * @param {Request} request
 * @returns {boolean}
 */
export function isAdminRequest(request) {
    return request.cookies?.get('mflower_admin_auth')?.value === 'authenticated';
}
