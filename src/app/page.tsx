import { DestinationMapSection } from "@/components/DestinationMapSection";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HomeCinema } from "@/components/home/HomeCinema";
import { PopularTours } from "@/components/PopularTours";
import { Quote } from "@/components/Quote";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { WhyChooseUs } from "@/components/WhyChooseUs";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export const instant = false;

export default async function Home() {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <>
      <Header variant="cinema" />
      <HomeCinema />
      <main>
        <PopularTours />
        <DestinationMapSection />
        <WhyChooseUs />
        <Quote />
      </main>
      <Footer />
      <WhatsAppFab
        title={dict.headerUi.whatsappTitle}
        subtitle={dict.headerUi.whatsappSubtitle}
        ariaLabel={dict.headerUi.whatsappAria}
      />
    </>
  );
}
