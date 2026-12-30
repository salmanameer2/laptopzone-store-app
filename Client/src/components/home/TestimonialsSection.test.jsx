import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TestimonialsSection from "./TestimonialsSection";
import { testimonials } from "../../data/testimonials";

describe("TestimonialsSection", () => {
  it("renders the original static customer reviews layout", () => {
    const { container } = render(<TestimonialsSection />);

    for (const testimonial of testimonials) {
      expect(screen.getByText(testimonial.name)).toBeTruthy();
      expect(screen.getByText(`“${testimonial.quote}”`)).toBeTruthy();
    }
    expect(screen.getByText("3.8 / 5")).toBeTruthy();
    expect(screen.getByText(/Business-provided rating/)).toBeTruthy();

    const figures = container.querySelectorAll("figure");
    expect(figures).toHaveLength(testimonials.length);

    const reviewsList = figures[0].parentElement;
    expect(reviewsList.className).toContain("no-scrollbar");
    expect(reviewsList.className).toContain("snap-x");
    expect(reviewsList.className).toContain("lg:grid-cols-2");
  });

  it("does not render carousel controls or autoplay markup", () => {
    const { container } = render(<TestimonialsSection />);

    expect(container.querySelector(".swiper")).toBeNull();
    expect(container.querySelector(".swiper-button-prev")).toBeNull();
    expect(container.querySelector(".swiper-button-next")).toBeNull();
    expect(container.querySelector(".testimonial-bullet")).toBeNull();
  });
});
