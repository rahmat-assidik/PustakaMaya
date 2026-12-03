import { redirect } from "next/navigation";
import MemberPortalPage from "@/components/pages/member-portal";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Portal Anggota",
};

export const instant = false;

export default async function PortalPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=%2Fportal");
  return <MemberPortalPage user={user} />;
}
