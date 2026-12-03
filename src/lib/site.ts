/**
 * Сайтын үндсэн хаяг. Домэйн авсны дараа Vercel дээр APP_URL=https://таны-домэйн.mn гэж тохируулна.
 * Тохируулаагүй бол Vercel-ийн production домэйныг автоматаар ашиглана.
 */
export function siteUrl() {
  const raw =
    process.env.APP_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}
