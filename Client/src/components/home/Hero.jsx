import { Link } from "react-router-dom";
import {
  ArrowRight,
  CreditCard,
  HandCoins,
  Headset,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Button from "../common/Button";
import FeatureStrip from "../common/FeatureStrip";

/** New hero artwork served from `Client/public/hero/hero-redesign.jpeg`. */
const HERO_BACKGROUND = "/hero/hero-redesign.jpeg";

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: "Free Delivery",
    subtitle: "Across Lahore",
  },
  {
    icon: ShieldCheck,
    title: "100% Genuine",
    subtitle: "Original products",
  },
  {
    icon: CreditCard,
    title: "Easy Installments",
    subtitle: "On selected cards",
  },
  {
    icon: Headset,
    title: "Expert Support",
    subtitle: "Before & after sales",
  },
];

/**
 * Full-width home page hero.
 * The 16:9 hero redesign artwork is applied as the section's CSS background
 * (cover, bottom-anchored so the laptop showcase is preserved). A responsive
 * graphite scrim keeps the left-aligned copy readable while leaving the
 * showpiece laptops clear. No separate <img> is rendered.
 */
export default function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="hero-stage relative isolate flex w-full items-start overflow-hidden bg-graphite text-white xl:items-center"
      style={{
        backgroundImage: `url(${HERO_BACKGROUND})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Graphite / warm-stone scrim: top-down on small screens, left-right on desktop */}
      <div
        className="hero-scrim pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      <div className="container-x relative z-10 py-9 sm:py-12 lg:py-16">
        <div className="max-w-[540px] animate-fade-up sm:max-w-[470px] lg:max-w-[500px] xl:max-w-[570px]">
          <p className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.24em] text-champagne sm:text-[11px]">
            <span className="h-px w-6 bg-champagne/60" aria-hidden="true" />
            New · Used · Refurbished
          </p>

          <h1
            id="hero-heading"
            className="mt-3 text-[32px] font-extrabold leading-[1.03] tracking-[-0.045em] text-white min-[380px]:text-[35px] sm:mt-4 sm:text-[44px] lg:text-[46px] xl:text-[56px]"
          >
            <span className="block">Powerful laptops.</span>
            <span className="block">Featherlight</span>
            <span className="block bg-linear-to-r from-champagne via-[#f3e9da] to-bronze bg-clip-text pb-1 text-transparent">
              by design.
            </span>
          </h1>

          <p className="mt-3 max-w-[430px] text-[13px] leading-relaxed text-white/75 sm:mt-4 sm:text-[14.5px] lg:max-w-[450px] xl:max-w-[490px]">
            From ultrathin ultrabooks to gaming powerhouses, find new, used
            and refurbished laptops at honest prices in Lahore — backed by
            genuine products and expert support.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
            <Button
              to="/laptops"
              variant="blue"
              size="md"
              className="max-[379px]:px-4 sm:h-12 sm:px-6 sm:text-sm"
            >
              Shop Laptops
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>

            <Button
              to="/contact"
              variant="white"
              size="md"
              className="max-[379px]:px-4 sm:h-12 sm:px-6 sm:text-sm"
            >
              <span className="grid size-6 place-items-center rounded-full bg-brand-light text-brand">
                <HandCoins className="size-3.5" aria-hidden="true" />
              </span>
              Wholesale Inquiry
            </Button>
          </div>

          <div className="mt-6 max-w-[520px] border-t border-white/15 pt-4 sm:mt-7 sm:pt-5">
            <FeatureStrip items={TRUST_ITEMS} variant="hero" />
          </div>

          {/* Compact category shortcuts on small screens */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-white/65 max-[379px]:gap-x-3 lg:hidden">
            <span className="text-champagne">Popular:</span>
            <Link
              to="/products?q=gaming"
              className="transition-colors hover:text-white"
            >
              Gaming
            </Link>
            <Link
              to="/products?q=business"
              className="transition-colors hover:text-white"
            >
              Business
            </Link>
            <Link
              to="/products?condition=used"
              className="transition-colors hover:text-white"
            >
              Used laptops
            </Link>
            <Link
              to="/accessories"
              className="transition-colors hover:text-white"
            >
              Accessories
            </Link>
          </div>
        </div>

        <p className="sr-only">
          Hero artwork: a featherlight silver laptop with a vivid creative
          display beside a second silver laptop seen from the lid, set on a
          soft platinum background.
        </p>
      </div>
    </section>
  );
}
