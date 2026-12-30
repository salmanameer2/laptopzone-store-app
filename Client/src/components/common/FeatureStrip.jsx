/**
 * Horizontal row of icon + title + subtitle features.
 * - variant="hero"  : compact 4-item trust row inside the hero
 * - variant="light" : service strip with dividers from small screens up
 */
export default function FeatureStrip({
  items,
  variant = "light",
  className = "",
}) {
  if (variant === "hero") {
    return (
      <div
        className={`grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-4 sm:gap-x-2.5 sm:gap-y-4 ${className}`}
      >
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className={`flex items-start gap-2 ${
                index > 0 ? "sm:border-l sm:border-white/15 sm:pl-2.5" : ""
              }`}
            >
              <Icon
                className="mt-0.5 size-[18px] shrink-0 text-champagne sm:size-5"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight text-white sm:text-[12px]">
                  {item.title}
                </p>
                <p className="mt-0.5 hidden text-[10.5px] leading-snug text-white/60 sm:block">
                  {item.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-0 lg:gap-x-0 ${className}`}
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <div
            key={item.title}
            className={`flex items-start gap-3 ${
              index > 0
                ? "sm:border-l sm:border-line sm:pl-4 lg:pl-6"
                : ""
            }`}
          >
            <Icon
              className="mt-0.5 size-6 shrink-0 text-brand"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <div>
              <p className="text-[12.5px] font-bold leading-tight text-ink">
                {item.title}
              </p>
              <p className="mt-1 text-[10.5px] leading-snug text-ink-500">
                {item.subtitle}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
