// Түүвэр өгөгдөл (prisma/seed.ts) болон дундын туслах функцууд.

export type Tour = {
  id: string;
  title: string;
  location: string;
  days: number;
  price: number;
  rating: number;
  category: "Аялал" | "Адал явдал" | "Соёл" | "Амралт";
  image: string; // градиент класс
  emoji: string;
  description: string;
  includes: string[];
  seats: number;
};

export type RoomStatus = "Сул" | "Захиалгатай" | "Цэвэрлэгээ" | "Засвар";

export type Room = {
  id: string;
  number: string;
  type: "Стандарт" | "Делюкс" | "Сюит" | "Гэр";
  property: string;
  price: number;
  capacity: number;
  status: RoomStatus;
};

export type BookingStatus = "Хүлээгдэж буй" | "Баталгаажсан" | "Буудалласан" | "Гарсан" | "Цуцалсан";

export type Booking = {
  id: string;
  guest: string;
  phone: string;
  email: string;
  roomId?: string;
  tourId?: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string;
  guests: number;
  total: number;
  paid: number;
  status: BookingStatus;
  source: "Онлайн дэлгүүр" | "Ресепшн" | "Утас" | "Booking.com";
};

export type PosItem = {
  id: string;
  name: string;
  price: number;
  category: "Хоол" | "Ундаа" | "Үйлчилгээ" | "Бэлэг";
  emoji: string;
};

export type Sale = {
  id: string;
  channel: "POS" | "Онлайн";
  items: { name: string; qty: number; price: number }[];
  total: number;
  method: "Бэлэн" | "Карт" | "QPay" | "Өрөөнд бичих";
  customer: string;
  createdAt: string; // ISO
};

export const tours: Tour[] = [
  {
    id: "gobi-5",
    title: "Говийн их аялал",
    location: "Өмнөговь",
    days: 5,
    price: 1_850_000,
    rating: 4.9,
    category: "Адал явдал",
    image: "from-amber-400 to-orange-600",
    emoji: "🐫",
    description:
      "Хонгорын элс, Ёлын ам, Баянзагийн улаан хадаар аялж, тэмээ унаж, гэр буудалд хонох 5 өдрийн багц аялал.",
    includes: ["Тээвэр (Land Cruiser)", "Гэр буудал 4 шөнө", "Өдөрт 3 удаа хоол", "Хөтөч", "Тэмээ унах"],
    seats: 12,
  },
  {
    id: "khuvsgul-4",
    title: "Хөвсгөл нуурын амралт",
    location: "Хөвсгөл",
    days: 4,
    price: 1_250_000,
    rating: 4.8,
    category: "Амралт",
    image: "from-sky-400 to-blue-700",
    emoji: "🏞️",
    description: "Монголын хөх сувд Хөвсгөл нуурт завиар аялж, цаатан айлд зочилно.",
    includes: ["Нислэг УБ–Мөрөн", "Амралтын газар 3 шөнө", "Завиар аялал", "Хоол"],
    seats: 16,
  },
  {
    id: "naadam-3",
    title: "Наадмын соёлын аялал",
    location: "Улаанбаатар",
    days: 3,
    price: 890_000,
    rating: 4.7,
    category: "Соёл",
    image: "from-rose-400 to-red-600",
    emoji: "🏹",
    description: "Үндэсний их баяр наадам, морин уралдаан, Чингис хааны хөшөө цогцолбор.",
    includes: ["Наадмын тасалбар", "Зочид буудал 2 шөнө", "Хөтөч", "Тээвэр"],
    seats: 30,
  },
  {
    id: "terelj-2",
    title: "Тэрэлжийн амралтын өдөр",
    location: "Төв аймаг",
    days: 2,
    price: 420_000,
    rating: 4.6,
    category: "Амралт",
    image: "from-emerald-400 to-green-700",
    emoji: "⛺",
    description: "Мэлхий хад, Арьяабал хийд, морь унах, гэрт хонох амралтын өдрийн аялал.",
    includes: ["Тээвэр", "Гэр 1 шөнө", "Морь унах", "Хоол"],
    seats: 20,
  },
  {
    id: "altai-7",
    title: "Алтай Таван Богд экспедиц",
    location: "Баян-Өлгий",
    days: 7,
    price: 3_200_000,
    rating: 5.0,
    category: "Адал явдал",
    image: "from-slate-400 to-indigo-700",
    emoji: "🏔️",
    description: "Мөсөн гол, бүргэдчдийн соёл, Таван Богдын бэлээр явган аялал.",
    includes: ["Нислэг", "Майхан бааз", "Мэргэжлийн хөтөч", "Бүх хоол", "Тоног төхөөрөмж"],
    seats: 8,
  },
  {
    id: "kharkhorin-3",
    title: "Хархорум, Эрдэнэ Зуу",
    location: "Өвөрхангай",
    days: 3,
    price: 760_000,
    rating: 4.7,
    category: "Соёл",
    image: "from-yellow-300 to-amber-700",
    emoji: "🛕",
    description: "Эзэнт гүрний нийслэл Хархорум, Эрдэнэ Зуу хийд, Орхоны хүрхрээ.",
    includes: ["Тээвэр", "Гэр буудал 2 шөнө", "Музейн тасалбар", "Хоол"],
    seats: 18,
  },
];

export const seedRooms: Room[] = [
  { id: "r101", number: "101", type: "Стандарт", property: "Хотын зочид буудал", price: 180_000, capacity: 2, status: "Сул" },
  { id: "r102", number: "102", type: "Стандарт", property: "Хотын зочид буудал", price: 180_000, capacity: 2, status: "Захиалгатай" },
  { id: "r103", number: "103", type: "Делюкс", property: "Хотын зочид буудал", price: 260_000, capacity: 3, status: "Цэвэрлэгээ" },
  { id: "r201", number: "201", type: "Делюкс", property: "Хотын зочид буудал", price: 260_000, capacity: 3, status: "Сул" },
  { id: "r202", number: "202", type: "Сюит", property: "Хотын зочид буудал", price: 420_000, capacity: 4, status: "Захиалгатай" },
  { id: "r203", number: "203", type: "Сюит", property: "Хотын зочид буудал", price: 420_000, capacity: 4, status: "Засвар" },
  { id: "g01", number: "Г-1", type: "Гэр", property: "Тэрэлж гэр бааз", price: 150_000, capacity: 4, status: "Сул" },
  { id: "g02", number: "Г-2", type: "Гэр", property: "Тэрэлж гэр бааз", price: 150_000, capacity: 4, status: "Сул" },
  { id: "g03", number: "Г-3", type: "Гэр", property: "Тэрэлж гэр бааз", price: 150_000, capacity: 4, status: "Захиалгатай" },
  { id: "g04", number: "Г-4", type: "Гэр", property: "Тэрэлж гэр бааз", price: 190_000, capacity: 6, status: "Цэвэрлэгээ" },
];

export const seedBookings: Booking[] = [
  { id: "BK-1001", guest: "Бат-Эрдэнэ Д.", phone: "99112233", email: "bat@example.com", roomId: "r102", checkIn: "2026-12-02", checkOut: "2026-12-05", guests: 2, total: 540_000, paid: 540_000, status: "Буудалласан", source: "Booking.com" },
  { id: "BK-1002", guest: "Sarah Miller", phone: "+1 555 0101", email: "sarah@example.com", roomId: "r202", checkIn: "2026-12-03", checkOut: "2026-12-07", guests: 3, total: 1_680_000, paid: 800_000, status: "Баталгаажсан", source: "Онлайн дэлгүүр" },
  { id: "BK-1003", guest: "Оюунчимэг Б.", phone: "88001122", email: "oyuna@example.com", roomId: "g03", checkIn: "2026-12-04", checkOut: "2026-12-06", guests: 4, total: 300_000, paid: 0, status: "Хүлээгдэж буй", source: "Утас" },
  { id: "BK-1004", guest: "Kenji Tanaka", phone: "+81 90 1234", email: "kenji@example.com", tourId: "gobi-5", checkIn: "2026-12-10", checkOut: "2026-12-15", guests: 2, total: 3_700_000, paid: 3_700_000, status: "Баталгаажсан", source: "Онлайн дэлгүүр" },
  { id: "BK-1005", guest: "Ганболд Т.", phone: "95553344", email: "ganaa@example.com", roomId: "r101", checkIn: "2026-11-28", checkOut: "2026-12-01", guests: 1, total: 540_000, paid: 540_000, status: "Гарсан", source: "Ресепшн" },
];

export const posItems: PosItem[] = [
  { id: "p1", name: "Бууз (5ш)", price: 12_000, category: "Хоол", emoji: "🥟" },
  { id: "p2", name: "Хуушуур", price: 4_500, category: "Хоол", emoji: "🥠" },
  { id: "p3", name: "Цуйван", price: 16_000, category: "Хоол", emoji: "🍜" },
  { id: "p4", name: "Өглөөний цай (буфет)", price: 25_000, category: "Хоол", emoji: "🍳" },
  { id: "p5", name: "Сүүтэй цай", price: 3_500, category: "Ундаа", emoji: "🍵" },
  { id: "p6", name: "Кофе", price: 7_000, category: "Ундаа", emoji: "☕" },
  { id: "p7", name: "Айраг (1л)", price: 9_000, category: "Ундаа", emoji: "🥛" },
  { id: "p8", name: "Ус", price: 2_000, category: "Ундаа", emoji: "💧" },
  { id: "p9", name: "Морь унах (1ц)", price: 40_000, category: "Үйлчилгээ", emoji: "🐎" },
  { id: "p10", name: "Сауна", price: 35_000, category: "Үйлчилгээ", emoji: "🧖" },
  { id: "p11", name: "Угаалга", price: 15_000, category: "Үйлчилгээ", emoji: "🧺" },
  { id: "p12", name: "Нисэх буудал хүргэлт", price: 60_000, category: "Үйлчилгээ", emoji: "🚐" },
  { id: "p13", name: "Ноолууран ороолт", price: 120_000, category: "Бэлэг", emoji: "🧣" },
  { id: "p14", name: "Шагай багц", price: 18_000, category: "Бэлэг", emoji: "🎲" },
  { id: "p15", name: "Ил захидал", price: 3_000, category: "Бэлэг", emoji: "💌" },
];

export const seedSales: Sale[] = [
  { id: "S-501", channel: "POS", items: [{ name: "Бууз (5ш)", qty: 2, price: 12_000 }, { name: "Сүүтэй цай", qty: 2, price: 3_500 }], total: 31_000, method: "QPay", customer: "Зочин", createdAt: "2026-12-03T09:12:00" },
  { id: "S-502", channel: "Онлайн", items: [{ name: "Тэрэлжийн амралтын өдөр", qty: 2, price: 420_000 }], total: 840_000, method: "Карт", customer: "Anna K.", createdAt: "2026-12-02T18:40:00" },
  { id: "S-503", channel: "POS", items: [{ name: "Морь унах (1ц)", qty: 3, price: 40_000 }], total: 120_000, method: "Өрөөнд бичих", customer: "Өрөө 102", createdAt: "2026-12-02T15:05:00" },
  { id: "S-504", channel: "POS", items: [{ name: "Ноолууран ороолт", qty: 1, price: 120_000 }], total: 120_000, method: "Карт", customer: "Зочин", createdAt: "2026-12-01T12:30:00" },
];

export const plans = [
  {
    name: "Starter",
    price: 99_000,
    desc: "Жижиг гэр бааз, гэр буудалд",
    features: ["10 хүртэл өрөө", "PMS захиалгын удирдлага", "1 POS касс", "Онлайн дэлгүүр (5 бүтээгдэхүүн)", "И-мэйл дэмжлэг"],
  },
  {
    name: "Pro",
    price: 249_000,
    desc: "Зочид буудал, аяллын компанид",
    features: ["50 хүртэл өрөө", "Суваг менежер (Booking, Airbnb)", "5 POS касс", "Хязгааргүй онлайн дэлгүүр", "QPay / карт төлбөр", "Тайлан, аналитик"],
    highlight: true,
  },
  {
    name: "Enterprise",
    price: 0,
    desc: "Сүлжээ буудал, олон салбартай",
    features: ["Хязгааргүй өрөө, салбар", "API & вебхүүк", "Хязгааргүй касс", "SSO, эрхийн удирдлага", "24/7 дэмжлэг, SLA"],
  },
];

// Сервер, хөтөч хоёр дээр ижил гаргахын тулд Intl ашиглахгүй (hydration зөрөхөөс сэргийлнэ)
export const fmt = (n: number) => {
  const v = Math.round(n);
  return (v < 0 ? "-" : "") + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "₮";
};

/** ISO огноог Улаанбаатарын цагаар (UTC+8) "YYYY-MM-DD HH:mm" болгоно */
export const fmtDateTime = (iso: string) => new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(0, 16).replace("T", " ");

export const nightsBetween = (a: string, b: string) => {
  const d = (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
  return Math.max(1, Math.round(d));
};

const weekday = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];

/** Хянах самбарын хугацааны цонх (Улаанбаатарын цагаар): өнөөдөр, 7 хоногийн өдрүүд */
export function dashboardWindow(now = Date.now()) {
  const today = fmtDateTime(new Date(now).toISOString()).slice(0, 10);
  const weekAgo = new Date(now - 7 * 86_400_000);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = fmtDateTime(new Date(now - (6 - i) * 86_400_000).toISOString()).slice(0, 10);
    const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
    return { date, label: i === 6 ? "Өнөөдөр" : weekday[dow], pos: 0, online: 0, pms: 0 };
  });
  return { today, weekAgo, days };
}
