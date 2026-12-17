import { redirect } from "next/navigation";
import { auth } from "@/auth";

const PM_ROLES = ["PM_OWNER", "PM_MANAGER", "PM_ACCOUNTING", "PM_COORDINATOR", "PM_VIEWER"];

export default async function PMLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/property-management/login");
  if (!PM_ROLES.includes(session.user.role as string)) redirect("/auth/login");
  return <>{children}</>;
}
