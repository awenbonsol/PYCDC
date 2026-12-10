import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { UnlinkedAccount } from "@/components/unlinked-account";
import { getStaffUser } from "@/lib/auth";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getStaffUser();
  if (!user) redirect("/login");
  if (!user.hasStaffProfile) return <UnlinkedAccount user={user} />;

  return <AppShell user={user}>{children}</AppShell>;
}
