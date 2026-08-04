import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AdminBar } from "@/components/admin/admin-bar";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    redirect("/login?next=/admin");
  }

  return (
    <>
      <AdminBar email={session.user.email} />
      <div className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        {children}
      </div>
    </>
  );
}
