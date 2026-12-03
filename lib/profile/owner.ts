import "server-only";
import { randomBytes } from "node:crypto";
import type { Profile, User } from "@prisma/client";
import { db } from "../db";

/** Not a server action (kept out of "use server" files so clients can't call it with an arbitrary user). */
export async function getOrCreateProfile(user: User): Promise<Profile> {
  const existing = await db.profile.findUnique({ where: { userId: user.id } });
  if (existing) return existing;
  return db.profile.create({
    data: {
      userId: user.id,
      slug: `draft-${randomBytes(6).toString("hex")}`,
      name: user.name ?? "",
    },
  });
}
