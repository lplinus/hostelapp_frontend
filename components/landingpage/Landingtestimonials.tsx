import SectionReveal from "@/components/ui/section-reveal";
import { CustomStarIcon } from "@/components/ui/custom-icons";
import { LandingPageResponse } from "@/lib/api/types";

interface LandingTestimonialsProps {
  data: LandingPageResponse | null;
}

const defaultTestimonials = [
  {
    text: "Booked a stunning private villa in Goa for our family holiday. The booking was seamless, pricing was completely transparent, and the property was pristine.",
    name: "Aarav Sharma",
    role: "Holiday Traveler, Mumbai",
    initial: "A",
  },
  {
    text: "Found a premium boutique hotel in Bangalore for my business trip. Instant digital check-in, high-speed Wi-Fi, and spacious rooms exactly as advertised.",
    name: "Meera Kapoor",
    role: "Business Guest, Delhi",
    initial: "M",
  },
];

export default function LandingTestimonials({ data }: LandingTestimonialsProps) {
  const displayTestimonials =
    data?.testimonials && data.testimonials.length > 0 ? data.testimonials : defaultTestimonials;

  return (
    <section id="reviews" className="py-8 sm:py-10 bg-background font-inter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Compact Header */}
        <SectionReveal>
          <div className="max-w-2xl mx-auto text-center mb-6 sm:mb-8">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
              {data?.testimonials_eyebrow || "Student Reviews"}
            </span>

            <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              {data?.testimonials_title_main || "Trusted by"}{" "}
              <span className="text-secondary font-normal">
                {data?.testimonials_title_italic || "Thousands of Students"}
              </span>
            </h2>
          </div>
        </SectionReveal>

        {/* Compact Cards */}
        <SectionReveal delay={0.1}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 max-w-4xl mx-auto">
            {displayTestimonials.map((t, idx) => (
              <figure
                key={idx}
                className="flex flex-col justify-between p-4 sm:p-5 bg-card rounded-2xl border border-border hover:border-primary hover:shadow-md transition-all duration-200 cursor-pointer"
              >
                <div>
                  <div className="flex gap-1 mb-2.5">
                    {[...Array(5)].map((_, i) => (
                      <CustomStarIcon key={i} className="w-3.5 h-3.5 shrink-0" fill="#1A1916" />
                    ))}
                  </div>

                  <blockquote className="text-xs sm:text-sm text-foreground/90 leading-relaxed font-normal mb-4">
                    “{t.text}”
                  </blockquote>
                </div>

                <figcaption className="flex items-center gap-3 pt-3 border-t border-border mt-auto">
                  <div className="w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center text-xs font-bold text-foreground shrink-0">
                    {t.initial || t.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground leading-tight truncate">
                      {t.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {t.role}
                    </p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </SectionReveal>

      </div>
    </section>
  );
}