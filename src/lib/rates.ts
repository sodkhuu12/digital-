// Улирлын үнэ тооцоолол — клиент (урьдчилсан дүн) болон сервер (жинхэнэ дүн) хоёулаа ашиглана.

export type RateRule = { name: string; roomType: string; startDate: string; endDate: string; price: number; active: boolean };

const addDay = (d: string, n = 1) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Ирэх өдрөөс гарах өдрийн өмнөх шөнө хүртэлх огноонууд */
export function eachNight(checkIn: string, checkOut: string) {
  const out: string[] = [];
  for (let d = checkIn; d < checkOut && out.length < 366; d = addDay(d)) out.push(d);
  return out;
}

/** Тухайн шөнийн үнэ: өрөөний төрөлд тохирох үнэ нь "*"-аас давуу, дараа нь хамгийн сүүлд эхэлсэн */
export function rateFor(room: { type: string; price: number }, date: string, rules: RateRule[]) {
  const hit = rules
    .filter((r) => r.active && (r.roomType === room.type || r.roomType === "*") && r.startDate <= date && date <= r.endDate)
    .sort((a, b) => Number(b.roomType !== "*") - Number(a.roomType !== "*") || b.startDate.localeCompare(a.startDate))[0];
  return { price: hit?.price ?? room.price, plan: hit?.name };
}

export function quoteRoom(room: { type: string; price: number }, checkIn: string, checkOut: string, rules: RateRule[]) {
  const nights = eachNight(checkIn, checkOut).map((date) => ({ date, ...rateFor(room, date, rules) }));
  return { nights, total: nights.reduce((a, n) => a + n.price, 0) };
}

export const applyDiscount = (total: number, percent: number) => Math.round((total * Math.min(100, Math.max(0, percent))) / 100);
