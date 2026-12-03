"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../db";
import { createSession, destroySession, hashPassword, isAdminEmail, verifyPassword } from "../auth";

const Creds = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export type AuthState = { error?: string } | undefined;

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Creds.extend({ name: z.string().trim().min(1, "Enter your name").max(80) }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
    name: form.get("name"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, password, name } = parsed.data;
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { error: "An account with this email already exists. Log in instead." };
  const user = await db.user.create({
    data: { email, name, passwordHash: await hashPassword(password), isAdmin: isAdminEmail(email) },
  });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Creds.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Invalid email or password." };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // same message either way: don't reveal which emails have accounts
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }
  await createSession(user.id);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
