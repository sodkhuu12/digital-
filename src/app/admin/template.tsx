// Хуудас солигдох бүрт зөөлөн шилжилт (template нь route бүрт дахин mount хийгддэг)
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page">{children}</div>;
}
