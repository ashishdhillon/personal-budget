export function isAuthRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/forgot-password")
  );
}

/** Pages a signed-out visitor may see; the middleware guards every other one. */
export function isPublicPath(pathname: string): boolean {
  return pathname === "/" || isAuthRoute(pathname);
}
