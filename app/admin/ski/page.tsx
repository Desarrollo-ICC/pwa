import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AdminShell from "@/components/admin/AdminShell";
import { db } from "@/lib/db";
import { activities, infoPages } from "@/lib/db/schema";
import { and, asc, eq, inArray, like } from "drizzle-orm";
import SkiAdminClient from "./SkiAdminClient";

export const dynamic = "force-dynamic";

export default async function SkiAdminPage() {
  const session = await auth();
  if (!session) redirect("/admin/login");
  const role = (session.user as { role?: string })?.role;
  const module = (session.user as { module?: string })?.module;
  if (role !== "superadmin" && module !== "actividades") redirect("/admin");

  const items = await db.select().from(activities).where(like(activities.category, "SKI –%")).orderBy(activities.category, asc(activities.order), asc(activities.id));
  const switches = await db.select().from(infoPages).where(and(eq(infoPages.block, "switch"), inArray(infoPages.page, ["ui-ski-rental", "guarda-ski", "clases-ski", "ui-centro-ski"])));
  return <AdminShell><SkiAdminClient initialItems={items} initialSwitches={switches} /></AdminShell>;
}
