import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { NAV_LINKS } from "../../utils/constants";
import { isNavLinkActive } from "../../utils/navigation";
import { useSiteSettings } from "../../context/SiteSettingsContext";
import {
  buildWhatsAppUrl,
  wholesaleWhatsAppUrl,
  WHATSAPP_MESSAGES,
} from "../../utils/format";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/65 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0f13]";

/**
 * Slide-down mobile navigation panel anchored under the floating header.
 * Matches the dark glass capsule with bronze accents.
 * Closes on link selection, outside click / tap and Escape; locks body
 * scroll while open and returns focus to the toggle on Escape.
 */
export default function MobileMenu({ open, onClose, triggerRef }) {
  const { business } = useSiteSettings();
  const menuRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    if (!open) return undefined;

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
        triggerRef?.current?.focus();
      }
    }

    function handleOutside(event) {
      const target = event.target;
      if (
        menuRef.current?.contains(target) ||
        triggerRef?.current?.contains(target)
      ) {
        return;
      }
      onClose();
    }

    const outsideEvents = ["pointerdown", "mousedown", "touchstart", "click"];
    document.addEventListener("keydown", handleKeyDown);
    outsideEvents.forEach((name) =>
      document.addEventListener(name, handleOutside, true),
    );

    return () => {
      body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      outsideEvents.forEach((name) =>
        document.removeEventListener(name, handleOutside, true),
      );
    };
  }, [open, onClose, triggerRef]);

  // Close automatically if the viewport grows into the desktop layout while
  // the panel is open, so the body scroll lock can never get stuck.
  useEffect(() => {
    if (!open) return undefined;
    if (typeof window.matchMedia !== "function") return undefined;

    const query = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event) => {
      if (event.matches) onClose();
    };

    query.addEventListener?.("change", handleChange);
    return () => query.removeEventListener?.("change", handleChange);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="pointer-events-auto fixed inset-0 z-0 cursor-default bg-black/45 backdrop-blur-sm animate-fade-in lg:hidden"
      />

      <div
        id="mobile-navigation"
        ref={menuRef}
        className="pointer-events-auto absolute inset-x-3 top-full z-30 mx-auto mt-1 w-auto max-w-[560px] animate-dropdown-in lg:hidden sm:inset-x-6 sm:mt-1.5"
      >
        <div className="max-h-[calc(100dvh-8.5rem)] overflow-y-auto overscroll-contain rounded-[28px] border border-bronze/25 bg-[#0d0f13]/90 p-3 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-[#0d0f13]/82 sm:p-4">
          <nav aria-label="Mobile navigation">
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => {
                const active = isNavLinkActive(location.pathname, link.to);
                return (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={`group flex min-h-12 items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-bold transition-colors duration-300 ${FOCUS_RING} ${
                        active
                          ? "border border-bronze/30 bg-linear-to-r from-bronze/25 via-bronze/10 to-transparent text-champagne"
                          : "border border-transparent text-white/80 hover:bg-bronze/15 hover:text-white"
                      }`}
                    >
                      {link.label}
                      <ArrowRight
                        className={`size-4 transition-transform duration-200 group-hover:translate-x-0.5 ${
                          active
                            ? "text-champagne"
                            : "text-white/40 group-hover:text-champagne"
                        }`}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-bronze/15 pt-3 sm:gap-2.5">
            <Link
              to="/laptops"
              onClick={onClose}
              className={`inline-flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-linear-to-r from-bronze via-[#c9a25a] to-bronze px-3 text-[12.5px] font-extrabold text-[#101216] shadow-[0_10px_24px_-12px_rgba(201,162,90,0.7),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-300 hover:from-champagne hover:via-champagne hover:to-[#c9a25a] sm:text-[13px] ${FOCUS_RING}`}
            >
              Shop Now
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
            <a
              href={wholesaleWhatsAppUrl()}
              target="_blank"
              rel="noreferrer"
              onClick={onClose}
              className={`inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-full border border-bronze/25 bg-white/[0.05] px-2.5 text-center text-[12.5px] font-bold text-white/90 transition-colors duration-300 hover:border-bronze/50 hover:bg-bronze/15 hover:text-champagne sm:px-3 sm:text-[13px] ${FOCUS_RING}`}
            >
              Wholesale Inquiry
            </a>
          </div>

          <div className="mt-3 rounded-2xl border border-bronze/15 bg-white/[0.04] p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-champagne/70">
              Need help choosing?
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/65">
              Message us on WhatsApp for honest advice, stock checks and
              wholesale quotes.
            </p>
            <a
              href={buildWhatsAppUrl(WHATSAPP_MESSAGES.general)}
              target="_blank"
              rel="noreferrer"
              onClick={onClose}
              className={`mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-whatsapp-dark text-[13px] font-bold text-white transition-colors hover:bg-[#178c43] ${FOCUS_RING}`}
            >
              <FaWhatsapp className="size-4" aria-hidden="true" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="mt-3 space-y-2.5 px-1 pb-1 text-[12.5px] text-white/65">
            <div className="flex items-start gap-2.5">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-bronze"
                aria-hidden="true"
              />
              <span>
                {business.address[0]}
                {business.address[1] ? `, ${business.address[1]}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="size-4 shrink-0 text-bronze" aria-hidden="true" />
              <a
                href={business.phoneHref}
                className="font-semibold text-white/80 transition-colors hover:text-champagne"
              >
                {business.phoneDisplay}
              </a>
            </div>
            {business.hours[0] && (
              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-bronze"
                  aria-hidden="true"
                />
                <span>
                  {business.hours[0].days}: {business.hours[0].time}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
