import { useCallback, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Menu, Search, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import Logo from "../common/Logo";
import SearchOverlay from "./SearchOverlay";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "../common/ThemeToggle";
import { NAV_LINKS } from "../../utils/constants";
import { isNavLinkActive } from "../../utils/navigation";
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from "../../utils/format";
import { useSiteSettings } from "../../context/SiteSettingsContext";
import useScrolled from "../../hooks/useScrolled";

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

const ICON_BUTTON =
  "icon-btn size-11 text-white/80 transition-colors duration-300 hover:bg-bronze/20 hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/65 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0f13]";

/**
 * Floating Laptop Zone header.
 * - A sticky dark-glass capsule with a low-opacity bronze hairline border,
 *   soft backdrop blur and pill-rounded corners sits over the dark hero and
 *   keeps its footprint so the page never shifts.
 * - Scrolling deepens the charcoal glass, border and shadow slightly for
 *   legibility over lighter page sections.
 * - Under `lg` the links collapse into an accessible glass dropdown panel.
 */
export default function Header() {
  const { business } = useSiteSettings();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolled();
  const location = useLocation();
  const menuButtonRef = useRef(null);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Overlays close themselves from their own links/buttons before navigating,
  // so no route-change effect is needed here.
  function openSearch() {
    setMenuOpen(false);
    setSearchOpen(true);
  }

  function toggleMenu() {
    setSearchOpen(false);
    setMenuOpen((open) => !open);
  }

  return (
    <>
      <header
        data-scrolled={scrolled ? "true" : "false"}
        className="pointer-events-none sticky top-0 z-50 h-[72px] lg:h-[84px]"
      >
        {/* Full-bleed dark glass backdrop so the capsule melts into the dark
            hero instead of sitting on a light strip. */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 z-0 backdrop-blur-xl backdrop-saturate-150 transition-[background-color] duration-500 ${EASE} ${
            scrolled
              ? "bg-[#0b0d11]/88 supports-[backdrop-filter]:bg-[#0b0d11]/76"
              : "bg-linear-to-b from-[#121418]/92 via-[#0c0e12]/84 to-[#0c0e12]/72"
          }`}
        />

        {/* Dark glass pill with a low-opacity bronze hairline border. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 flex items-center justify-center px-3 py-1.5 sm:px-4 sm:py-2 lg:px-6"
        >
          <div
            className={`h-full w-full max-w-[1280px] rounded-full border backdrop-blur-xl backdrop-saturate-150 transition-[background-color,border-color,box-shadow] duration-500 ${EASE} ${
              scrolled
                ? "border-bronze/40 bg-white/[0.065] shadow-[0_18px_42px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.16),0_0_24px_rgba(201,162,90,0.08)]"
                : "border-bronze/30 bg-white/[0.045] shadow-[0_14px_36px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)]"
            }`}
          />
        </div>

        <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-[1280px] items-center justify-between gap-3 px-6 sm:px-8 lg:px-10">
          <Logo
            inverse
            onClick={closeMenu}
            className="pointer-events-auto relative z-10"
          />

          <nav
            aria-label="Primary navigation"
            className="pointer-events-auto absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border border-bronze/20 bg-black/20 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-md lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const active = isNavLinkActive(location.pathname, link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? "page" : undefined}
                  className={`group relative inline-flex h-10 items-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold tracking-[-0.005em] transition-[color,background-color,box-shadow] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/65 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0f13] xl:px-4 xl:text-[13px] ${
                    active
                      ? "bg-linear-to-b from-bronze/35 via-bronze/15 to-bronze/5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_20px_rgba(201,162,90,0.12)]"
                      : "text-white/75 hover:bg-bronze/15 hover:text-white"
                  }`}
                >
                  {link.label}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-[5px] left-1/2 h-[2px] -translate-x-1/2 rounded-full bg-linear-to-r from-bronze via-champagne to-bronze transition-all duration-300 ${
                      active
                        ? "w-4 opacity-100 shadow-[0_0_8px_rgba(217,199,173,0.65)]"
                        : "w-0 opacity-0 group-hover:w-2 group-hover:opacity-50"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="pointer-events-auto relative z-10 flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search products"
              className={ICON_BUTTON}
            >
              <Search className="size-[19px]" aria-hidden="true" />
            </button>

            <ThemeToggle className={ICON_BUTTON} />

            <a
              href={buildWhatsAppUrl(WHATSAPP_MESSAGES.general)}
              target="_blank"
              rel="noreferrer"
              onClick={closeMenu}
              aria-label={`Chat with ${business.name} on WhatsApp`}
              title="Chat on WhatsApp"
              className="icon-btn hidden size-11 text-[#7ee2a0] transition-colors duration-300 hover:bg-emerald-400/15 hover:text-[#a7f3c0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/65 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0f13] sm:inline-flex"
            >
              <FaWhatsapp className="size-[21px]" aria-hidden="true" />
            </a>

            <Link
              to="/laptops"
              onClick={closeMenu}
              className="group ml-1 hidden h-10 items-center gap-1.5 rounded-full bg-linear-to-r from-bronze via-[#c9a25a] to-bronze px-4 text-[12.5px] font-extrabold tracking-[0.005em] text-[#101216] shadow-[0_10px_24px_-12px_rgba(201,162,90,0.7),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-300 hover:from-champagne hover:via-champagne hover:to-[#c9a25a] hover:shadow-[0_12px_28px_-10px_rgba(217,199,173,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0f13] sm:inline-flex"
            >
              Shop Now
              <ArrowRight
                className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={toggleMenu}
              aria-label={
                menuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              className={`${ICON_BUTTON} ml-0.5 lg:hidden`}
            >
              {menuOpen ? (
                <X className="size-[22px]" aria-hidden="true" />
              ) : (
                <Menu className="size-[22px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <MobileMenu
            open={menuOpen}
            onClose={closeMenu}
            triggerRef={menuButtonRef}
          />
        )}
      </header>

      <SearchOverlay open={searchOpen} onClose={closeSearch} />
    </>
  );
}
