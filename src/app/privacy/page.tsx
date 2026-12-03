import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLocale()) === "en" ? "Privacy Policy" : "Нууцлалын бодлого", alternates: { canonical: "/privacy" } };
}

const mn: LegalSection[] = [
  { h: "Цуглуулах мэдээлэл", p: ["Бүртгэлийн нэр, и-мэйл; захиалагчийн нэр, утас, и-мэйл; захиалга, борлуулалтын түүх; аюулгүй байдлын зорилгоор IP хаяг, нэвтрэлтийн түүх."] },
  { h: "Ашиглах зорилго", p: ["Захиалга, төлбөр боловсруулах, бүртгэлийг хамгаалах, үйлчилгээг сайжруулах. Мэдээллийг зар сурталчилгааны зорилгоор худалдахгүй."] },
  { h: "Төлбөрийн мэдээлэл", p: ["Картын болон банкны мэдээллийг бид хадгалахгүй. Төлбөрийг QPay болон банкны апп боловсруулна."] },
  { h: "Хадгалалт, хамгаалалт", p: ["Нууц үгийг bcrypt-ээр хэшилж, сессийн токеныг хэш хэлбэрээр хадгална. Бүх холболт HTTPS-ээр шифрлэгдэнэ."] },
  { h: "Cookie", p: ["Зөвхөн нэвтрэлт, хэл, өнгөний горимд шаардлагатай cookie ашиглана. Гуравдагч этгээдийн мөрдөх cookie ашиглахгүй."] },
  { h: "Таны эрх", p: ["Өөрийн мэдээллийг харах, засах, устгуулах хүсэлтийг байгууллагын админ эсвэл бидэнд илгээж болно."] },
];
const en: LegalSection[] = [
  { h: "Information we collect", p: ["Account name and email; customer name, phone and email; booking and sales history; IP address and sign-in history for security."] },
  { h: "How we use it", p: ["To process bookings and payments, protect accounts and improve the service. We never sell data for advertising."] },
  { h: "Payment data", p: ["We do not store card or bank details. Payments are processed by QPay and banking apps."] },
  { h: "Storage and security", p: ["Passwords are hashed with bcrypt and session tokens are stored hashed. All connections are encrypted with HTTPS."] },
  { h: "Cookies", p: ["We only use cookies required for sign-in, language and color mode. No third-party tracking cookies."] },
  { h: "Your rights", p: ["You may request access to, correction or deletion of your data from your organization's admin or from us."] },
];

export default async function PrivacyPage() {
  const isEn = (await getLocale()) === "en";
  return (
    <LegalPage
      title={isEn ? "Privacy Policy" : "Нууцлалын бодлого"}
      updated={isEn ? "Last updated: December 2026" : "Сүүлд шинэчилсэн: 2026 оны 12-р сар"}
      intro={isEn ? "This policy explains what data Digital Business collects and how it is protected." : "Энэхүү бодлого нь Digital Business ямар мэдээлэл цуглуулж, хэрхэн хамгаалдгийг тайлбарлана."}
      sections={isEn ? en : mn}
      back={isEn ? "Home" : "Нүүр"}
    />
  );
}
