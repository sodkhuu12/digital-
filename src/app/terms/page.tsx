import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal-page";
import { getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLocale()) === "en" ? "Terms of Service" : "Үйлчилгээний нөхцөл", alternates: { canonical: "/terms" } };
}

const mn: LegalSection[] = [
  { h: "Үйлчилгээ", p: ["Digital Business нь зочид буудал, гэр бааз, аяллын компанид зориулсан захиалга (PMS), POS касс, онлайн дэлгүүр, QPay төлбөрийн үүлэн платформ юм."] },
  { h: "Бүртгэл", p: ["Бүртгэл үүсгэсэн хүн тухайн байгууллагын эзэмшигч болно. Нэвтрэх мэдээллээ нууцлах, багийн гишүүдийн эрхийг зөв тохируулах үүргийг хэрэглэгч хариуцна."] },
  { h: "Төлбөр", p: ["Захиалагчийн төлбөрийг QPay-ээр шууд таны байгууллагын мерчант данс руу хүлээн авна. Платформын багцын төлбөрийг сонгосон үнийн дагуу сар бүр төлнө."] },
  { h: "Хэрэглэгчийн өгөгдөл", p: ["Таны оруулсан захиалга, зочин, борлуулалтын өгөгдөл таных хэвээр байна. Бид үүнийг зөвхөн үйлчилгээ үзүүлэх зорилгоор боловсруулна."] },
  { h: "Хориглох зүйл", p: ["Платформыг хууль бус үйл ажиллагаа, залилан, бусдын эрхийг зөрчих зорилгоор ашиглахыг хориглоно. Зөрчсөн тохиолдолд бүртгэлийг түдгэлзүүлж болно."] },
  { h: "Хариуцлага", p: ["Үйлчилгээг тасралтгүй, найдвартай ажиллуулахыг эрмэлзэх боловч гуравдагч этгээдийн (банк, QPay, интернэт) доголдлоос үүдэх хохирлыг хариуцахгүй."] },
  { h: "Өөрчлөлт", p: ["Нөхцөлд өөрчлөлт орвол энэ хуудсанд нийтэлж, мэдэгдэнэ."] },
];
const en: LegalSection[] = [
  { h: "Service", p: ["Digital Business is a cloud platform for hotels, ger camps and tour operators providing a PMS, POS register, online shop and QPay payments."] },
  { h: "Accounts", p: ["The person who signs up becomes the owner of the organization and is responsible for keeping credentials safe and assigning team roles correctly."] },
  { h: "Payments", p: ["Customer payments are collected through QPay directly into your organization's merchant account. Platform plans are billed monthly at the selected price."] },
  { h: "Customer data", p: ["Bookings, guest and sales data you enter remain yours. We process it only to provide the service."] },
  { h: "Prohibited use", p: ["Using the platform for illegal activity, fraud or infringing the rights of others is prohibited and may lead to suspension."] },
  { h: "Liability", p: ["We strive for reliable, uninterrupted service but are not liable for losses caused by third parties (banks, QPay, internet providers)."] },
  { h: "Changes", p: ["Changes to these terms will be published on this page."] },
];

export default async function TermsPage() {
  const isEn = (await getLocale()) === "en";
  return (
    <LegalPage
      title={isEn ? "Terms of Service" : "Үйлчилгээний нөхцөл"}
      updated={isEn ? "Last updated: December 2026" : "Сүүлд шинэчилсэн: 2026 оны 12-р сар"}
      intro={isEn ? "By using Digital Business you agree to the following terms." : "Digital Business-ийг ашигласнаар та дараах нөхцөлийг зөвшөөрсөнд тооцно."}
      sections={isEn ? en : mn}
      back={isEn ? "Home" : "Нүүр"}
    />
  );
}
