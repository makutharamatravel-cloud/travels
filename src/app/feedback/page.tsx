import { TourFeedbackForm } from "@/components/feedback/TourFeedbackForm";
import { PageIntro } from "@/components/layout/PageIntro";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

type Props = { searchParams: Promise<{ tour?: string }> };

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: `${dict.feedbackPage.title} | ${dict.site.name}`,
    description: dict.feedbackPage.intro,
  };
}

export default async function FeedbackPage({ searchParams }: Props) {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const page = dict.feedbackPage;
  const { tour: tourParam } = await searchParams;
  const packages = await getPackages(locale);
  const tours = packages.map((pkg) => ({ slug: pkg.slug, name: pkg.name }));

  return (
    <SiteShell>
      <section className="border-b border-stone-200/80 bg-stone-100/40 px-6 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <PageIntro
            align="center"
            eyebrow={page.eyebrow}
            title={page.title}
            subtitle={page.intro}
          />
        </div>
      </section>

      <section className="px-6 py-14 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-xl">
          <TourFeedbackForm
            copy={page.form}
            tours={tours}
            initialTourSlug={tourParam?.trim() ?? ""}
          />
        </div>
      </section>
    </SiteShell>
  );
}