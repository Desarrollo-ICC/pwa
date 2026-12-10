import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { restaurantItems } from "@/lib/db/schema";
import { and, eq, asc } from "drizzle-orm";

export async function GET() {
  const items = await db.select().from(restaurantItems).where(and(eq(restaurantItems.restaurant, "arboleda"), eq(restaurantItems.active, true))).orderBy(asc(restaurantItems.order));
  return NextResponse.json({ items });
}
