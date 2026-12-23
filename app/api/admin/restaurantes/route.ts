import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { restaurantItems } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { logAction } from "@/lib/logger";
import { autoTranslate } from "@/lib/deepl";

async function getSession() {
  const session = await auth();
  if (!session) return null;
  const role = (session.user as { role?: string })?.role;
  const module = (session.user as { module?: string })?.module;
  if (role !== "superadmin" && module !== "restaurantes") return null;
  return session;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const translations = await autoTranslate({ name: body.name, description: body.description });
  const [item] = await db.insert(restaurantItems).values({ restaurant: body.restaurant, category: body.category, subcategory: body.subcategory, name: body.name, description: body.description, price: body.price, order: body.order ?? 99, translations }).returning();
  await logAction({ type: "admin", action: "create_item", module: "restaurantes", actorName: session.user?.name, actorEmail: session.user?.email, details: `Creó ítem: ${body.name} en ${body.restaurant}` });
  return NextResponse.json({ item });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const translations = await autoTranslate({ name: body.name, description: body.description });
  const [item] = await db.update(restaurantItems).set({ category: body.category, subcategory: body.subcategory, name: body.name, description: body.description, price: body.price, translations }).where(eq(restaurantItems.id, body.id)).returning();
  await logAction({ type: "admin", action: "update_item", module: "restaurantes", actorName: session.user?.name, actorEmail: session.user?.email, details: `Actualizó ítem: ${body.name}` });
  return NextResponse.json({ item });
}

// Habilitar / deshabilitar sin tocar el resto del contenido
export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  // Renombrar categoría o subcategoría completa
  if (body.rename) {
    const { restaurant, category, subcategory, to } = body.rename as { restaurant: string; category: string; subcategory?: string; to: string };
    const name = String(to ?? "").trim();
    if (!restaurant || !category || !name) return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    const scope = and(eq(restaurantItems.restaurant, restaurant), eq(restaurantItems.category, category));
    if (subcategory) await db.update(restaurantItems).set({ subcategory: name }).where(and(scope, eq(restaurantItems.subcategory, subcategory)));
    else await db.update(restaurantItems).set({ category: name }).where(scope);
    await logAction({ type: "admin", action: "rename_category", module: "restaurantes", actorName: session.user?.name, actorEmail: session.user?.email, details: `Renombró ${subcategory ? "subcategoría" : "categoría"} “${subcategory ?? category}” → “${name}” (${restaurant})` });
    return NextResponse.json({ ok: true });
  }
  const [row] = await db.update(restaurantItems).set({ active: !!body.active }).where(eq(restaurantItems.id, body.id)).returning();
  await logAction({ type: "admin", action: "toggle_active", module: "restaurantes", actorName: session.user?.name, actorEmail: session.user?.email, details: `${body.active ? "Habilitó" : "Deshabilitó"} ítem: ${row?.name ?? body.id}` });
  return NextResponse.json({ row });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  await db.delete(restaurantItems).where(eq(restaurantItems.id, body.id));
  await logAction({ type: "admin", action: "delete_item", module: "restaurantes", actorName: session.user?.name, actorEmail: session.user?.email, details: `Eliminó ítem id:${body.id}` });
  return NextResponse.json({ ok: true });
}
