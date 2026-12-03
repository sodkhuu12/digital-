// Эрхийн тохиргоо — клиент болон серверт хоёуланд нь ашиглагдана.
// Жинхэнэ хамгаалалт нь серверт (server actions) хийгдэнэ; UI зөвхөн нуудаг.

export type Role = "owner" | "admin" | "member";

export const roleLabel: Record<Role, string> = {
  owner: "Эзэмшигч",
  admin: "Админ",
  member: "Ажилтан",
};

export const roleRank: Record<Role, number> = { member: 1, admin: 2, owner: 3 };

export type Permission =
  | "dashboard.view"
  | "finance.view" // орлого, тайлан
  | "bookings.manage"
  | "bookings.delete"
  | "rooms.manage" // өрөөний төлөв
  | "rooms.edit" // өрөө нэмэх/засах/устгах
  | "pos.use"
  | "sales.view"
  | "sales.refund"
  | "catalog.manage" // аялал, POS бараа
  | "team.view"
  | "team.manage"
  | "settings.manage"
  | "billing.manage"
  | "audit.view"
  | "org.delete"
  | "guests.manage"
  | "housekeeping.manage"
  | "maintenance.manage"
  | "folio.manage"
  | "rates.manage"
  | "inventory.use"
  | "inventory.manage"
  | "expenses.manage"
  | "reports.view";

const matrix: Record<Permission, Role[]> = {
  "dashboard.view": ["owner", "admin", "member"],
  "finance.view": ["owner", "admin"],
  "bookings.manage": ["owner", "admin", "member"],
  "bookings.delete": ["owner", "admin"],
  "rooms.manage": ["owner", "admin", "member"],
  "rooms.edit": ["owner", "admin"],
  "pos.use": ["owner", "admin", "member"],
  "sales.view": ["owner", "admin"],
  "sales.refund": ["owner", "admin"],
  "catalog.manage": ["owner", "admin"],
  "team.view": ["owner", "admin"],
  "team.manage": ["owner", "admin"],
  "settings.manage": ["owner", "admin"],
  "billing.manage": ["owner"],
  "audit.view": ["owner", "admin"],
  "org.delete": ["owner"],
  "guests.manage": ["owner", "admin", "member"],
  "housekeeping.manage": ["owner", "admin", "member"],
  "maintenance.manage": ["owner", "admin", "member"],
  "folio.manage": ["owner", "admin", "member"],
  "rates.manage": ["owner", "admin"],
  "inventory.use": ["owner", "admin", "member"],
  "inventory.manage": ["owner", "admin"],
  "expenses.manage": ["owner", "admin"],
  "reports.view": ["owner", "admin"],
};

export const can = (role: Role | undefined, p: Permission) => !!role && matrix[p].includes(role);

/** actor нь target хэрэглэгчийн эрхийг target→next болгож өөрчилж чадах эсэх */
export function canAssignRole(actor: Role, current: Role, next: Role) {
  if (actor === "owner") return true;
  // админ зөвхөн ажилтныг удирдана, хэнийг ч owner/admin болгож чадахгүй
  if (actor === "admin") return current === "member" && next === "member";
  return false;
}

export const permissionTable = Object.entries(matrix) as [Permission, Role[]][];

export const permissionLabel: Record<Permission, string> = {
  "dashboard.view": "Хянах самбар харах",
  "finance.view": "Орлого, санхүүгийн үзүүлэлт",
  "bookings.manage": "Захиалга үүсгэх, засах",
  "bookings.delete": "Захиалга устгах",
  "rooms.manage": "Өрөөний төлөв солих",
  "rooms.edit": "Өрөө нэмэх, засах, устгах",
  "pos.use": "POS касс ашиглах",
  "sales.view": "Борлуулалтын тайлан",
  "sales.refund": "Гүйлгээ буцаах",
  "catalog.manage": "Аялал, POS бараа удирдах",
  "team.view": "Багийн гишүүдийг харах",
  "team.manage": "Гишүүн нэмэх, хасах",
  "settings.manage": "Байгууллагын тохиргоо",
  "billing.manage": "Багц, төлбөр",
  "audit.view": "Үйлдлийн түүх",
  "org.delete": "Байгууллага устгах",
  "guests.manage": "Зочны бүртгэл (CRM)",
  "housekeeping.manage": "Өрөө цэвэрлэгээ",
  "maintenance.manage": "Засвар, эвдрэлийн бүртгэл",
  "folio.manage": "Зочны тооцоо, нэмэлт төлбөр",
  "rates.manage": "Үнэ, багц, хөнгөлөлт",
  "inventory.use": "Агуулахаас зарлагадах",
  "inventory.manage": "Агуулах удирдах",
  "expenses.manage": "Зардал бүртгэх",
  "reports.view": "Тайлан, шинжилгээ",
};
