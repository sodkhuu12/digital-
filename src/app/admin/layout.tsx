import { AdminSidebar } from "@/components/admin-nav";
import { requireUser } from "@/lib/server/auth";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <AdminSidebar role={user.role} name={user.name} email={user.email} orgName={user.org.name} plan={user.org.plan} slug={user.org.slug} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1400px]">{children}</div>
      </main>
    </div>
  );
}
