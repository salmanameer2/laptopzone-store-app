import { Headset, RotateCcw, ShieldCheck } from "lucide-react";
import FeatureStrip from "../common/FeatureStrip";

const SERVICES = [
  {
    icon: RotateCcw,
    title: "7-Day Returns",
    subtitle: "Hassle-free & simple",
  },
  {
    icon: ShieldCheck,
    title: "Official Warranty",
    subtitle: "100% genuine products",
  },
  {
    icon: Headset,
    title: "Expert Support",
    subtitle: "Chat, call or visit us",
  },
];

/**
 * Three-item service strip shown between the promo banners and testimonials.
 */
export default function ServiceStrip() {
  return (
    <section aria-label="Our services" className="container-x py-8 sm:py-9">
      <div className="rounded-2xl border border-line bg-card px-5 py-6 shadow-subtle sm:px-7">
        <FeatureStrip items={SERVICES} variant="light" />
      </div>
    </section>
  );
}
