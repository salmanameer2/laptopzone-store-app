/**
 * Shared active-route logic for the primary navigation.
 * Product detail pages (`/products/:slug`) belong to "All Products".
 */
export function isNavLinkActive(pathname, to) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}
