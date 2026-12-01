import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <>
      <Header />
      <main className="min-h-[70vh] min-w-0 overflow-x-hidden">{children}</main>
      <Footer />
      <WhatsAppFab
        title={dict.headerUi.whatsappTitle}
        subtitle={dict.headerUi.whatsappSubtitle}
        ariaLabel={dict.headerUi.whatsappAria}
      />
    </>
  );
}