// Англи орчуулга: монгол эх бичвэр → англи. Хэсэг бүр тусдаа файлд.
import { adminBizEn } from "./admin-biz";
import { adminOpsEn } from "./admin-ops";
import { common } from "./common";
import { errorsEn } from "./errors";
import { publicEn } from "./public";

export const en: Record<string, string> = {
  ...common,
  ...publicEn,
  ...adminOpsEn,
  ...adminBizEn,
  ...errorsEn,
  // prefs.tsx
  "Өнгөний горим": "Color mode",
  Цайвар: "Light",
  Бараан: "Dark",
  Системийн: "System",
  Хэл: "Language",
};
