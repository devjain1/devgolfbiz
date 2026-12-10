import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/admin-auth";
import TrackerDashboard from "./tracker-dashboard";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  if (!(await hasAdminSession())) redirect("/admin");
  return <TrackerDashboard />;
}
