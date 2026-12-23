import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { gymClasses } from "@/lib/db/schema";
import { asc, eq } from "drizzle-orm";

export async function GET() {
  const classes = await db.select().from(gymClasses).where(eq(gymClasses.active, true)).orderBy(asc(gymClasses.order));
  return NextResponse.json({ classes });
}
