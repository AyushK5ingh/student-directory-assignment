"use server";

import { revalidatePath } from "next/cache";
import { db } from "../db";
import { requireAdmin } from "../auth";

export async function setResearcher(profileId: string, on: boolean) {
  await requireAdmin();
  const p = await db.profile.update({ where: { id: profileId }, data: { isResearcher: on } });
  revalidatePath("/");
  revalidatePath(`/students/${p.slug}`);
  revalidatePath("/admin");
}

export async function adminUnpublish(profileId: string) {
  await requireAdmin();
  const p = await db.profile.update({ where: { id: profileId }, data: { status: "DRAFT" } });
  revalidatePath("/");
  revalidatePath(`/students/${p.slug}`);
  revalidatePath("/admin");
}
