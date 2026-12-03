import type { Theme } from "./config";

/** Хуудас ачаалахаас өмнө theme класс тавина (анивчихаас сэргийлнэ) */
export const themeScript = (theme: Theme) =>
  `(function(){try{var t=${JSON.stringify(theme)};var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
