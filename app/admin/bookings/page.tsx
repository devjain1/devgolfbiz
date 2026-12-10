import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/admin-auth";
import BookingAdmin from "./booking-admin";

export default async function AdminBookingsPage() {
  if (!(await hasAdminSession())) redirect("/admin");
  return <BookingAdmin />;
}
