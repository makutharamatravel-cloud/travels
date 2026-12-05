import { ContactForm } from "@/components/ContactForm";
import { CalligraphyAccent } from "@/components/decor/CalligraphyAccent";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { formatOfficeRange, getJakartaClock, isOfficeOpen, OFFICE_HOURS } from "@/lib/office-hours";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: `${dict.contactPage.title} | ${dict.site.name}`,
    description: dict.contactPage.intro,
  };
}

export default async function ContactPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const page = dict.contactPage;
  const clock = getJakartaClock();
  const open = isOfficeOpen(clock.dayId, clock.minutes);
  const today = OFFICE_HOURS.find((day) => day.id === clock.dayId) ?? OFFICE_HOURS[0];

  return (
    <SiteShell>
      <section className="px-6 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
          <div>
            <CalligraphyAccent className="mb-6" />
            <h1 className="font-display text-4xl text-charcoal">{page.title}</h1>
            <p className="mt-4 max-w-md font-sans text-sm leading-relaxed text-charcoal/70">{page.intro}</p>
            <dl className="mt-10 space-y-4 font-sans text-sm text-charcoal/80">
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase">
                  Studio
                </dt>
                <dd className="mt-1">{page.studioName}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase">
                  Address
                </dt>
                <dd className="mt-1">{page.address}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase">
                  Email
                </dt>
                <dd className="mt-1">
                  <a href={`mailto:${page.email}`} className="underline hover:text-charcoal">
                    {page.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase">
                  Phone
                </dt>
                <dd className="mt-1">{page.phoneNote}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase">
                  {page.hoursTitle}
                </dt>
                <dd className="mt-2">
                  <p className="font-sans text-sm">
                    <span className={open ? "font-semibold text-emerald-700" : "font-semibold text-charcoal/55"}>
                      {open ? page.openNow : page.closedNow}
                    </span>
                    <span className="text-charcoal/70">
                      {" "}
                      · {formatOfficeRange(today.open, today.close, locale)} WIB
                    </span>
                  </p>
                  <ul className="mt-3 max-w-sm">
                    {OFFICE_HOURS.map((day) => {
                      const isToday = day.id === clock.dayId;
                      return (
                        <li
                          key={day.id}
                          className={`flex items-baseline justify-between gap-6 border-b border-stone-200/80 py-1.5 last:border-b-0 ${
                            isToday ? "font-semibold text-charcoal" : "text-charcoal/70"
                          }`}
                        >
                          <span>{page.days[day.id]}</span>
                          <span className="tabular-nums">{formatOfficeRange(day.open, day.close, locale)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </dd>
              </div>
            </dl>
          </div>
          <div className="paper-shadow h-fit self-start border border-stone-200 bg-parchment p-8">
            <ContactForm copy={page.form} />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}