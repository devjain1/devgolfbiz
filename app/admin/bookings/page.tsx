import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/admin-auth";
import BookingAdmin from "./booking-admin";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  if (!(await hasAdminSession())) redirect("/admin");
  return <BookingAdmin />;
}
