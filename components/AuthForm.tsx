"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/lib/actions/auth";

export function AuthForm({ mode, next, demo }: { mode: "login" | "signup"; next?: string; demo?: { email: string; password: string } | null }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, undefined);
  const input =
    "mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-ink focus:border-spark focus:outline-none focus:ring-2 focus:ring-spark/20";
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink">{mode === "login" ? "Welcome back" : "Create your student profile"}</h1>
      <p className="mt-1 text-sm text-ink/60">
        {mode === "login" ? "Log in to manage your directory profile." : "Free and takes two minutes. Nothing is public until you choose."}
      </p>
      <form action={action} className="mt-6 space-y-4">
        {mode === "signup" && (
          <label className="block text-sm font-medium text-ink">
            Full name
            <input name="name" required autoComplete="name" className={input} />
          </label>
        )}
        <label className="block text-sm font-medium text-ink">
          Email
          <input name="email" type="email" required autoComplete="email" defaultValue={demo?.email} className={input} />
        </label>
        <label className="block text-sm font-medium text-ink">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            defaultValue={demo?.password}
            className={input}
          />
        </label>
        {next && <input type="hidden" name="next" value={next} />}
        {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
        <button disabled={pending} className="h-11 w-full rounded-xl bg-spark font-semibold text-white hover:bg-deep disabled:opacity-60">
          {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-ink/60">
        {mode === "login" ? (
          <>New here? <Link href="/signup" className="font-semibold text-spark">Create a profile</Link></>
        ) : (
          <>Already have an account? <Link href="/login" className="font-semibold text-spark">Log in</Link></>
        )}
      </p>
    </div>
  );
}
