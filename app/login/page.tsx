import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; demo?: string }> }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const sp = await searchParams;
  const demo =
    sp.demo !== undefined && process.env.DEMO_EMAIL && process.env.DEMO_PASSWORD
      ? { email: process.env.DEMO_EMAIL, password: process.env.DEMO_PASSWORD }
      : null;
  return (
    <main className="px-4 py-12 sm:py-20">
      <AuthForm mode="login" next={sp.next} demo={demo} />
      {process.env.DEMO_EMAIL && !demo && (
        <p className="mt-4 text-center text-sm text-ink/60">
          Reviewing? <a href="/login?demo" className="font-semibold text-spark">Use the demo account</a>
        </p>
      )}
    </main>
  );
}
