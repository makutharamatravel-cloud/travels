import { SectionIntro } from "@/components/layout/SectionIntro";
import { TestimonialsCarousel } from "@/components/destinations/TestimonialsCarousel";
import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";

type SectionLabels = {
  eyebrow: string;
  titleScript: string;
};

export function DestinationCityTestimonials({
  profile,
  labels,
}: {
  profile: DestinationCityProfile;
  labels: SectionLabels;
}) {
  return (
    <section className="laora-dest-section border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          eyebrow={labels.eyebrow}
          title={profile.testimonialsTitle}
          titleScript={labels.titleScript}
        />
        <TestimonialsCarousel
          items={profile.testimonials.filter((item) => item.quote.trim() || item.name.trim())}
        />
      </div>
    </section>
  );
}