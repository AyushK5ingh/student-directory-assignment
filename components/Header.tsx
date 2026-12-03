import Link from "next/link";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";

export async function Header() {
  const user = await getCurrentUser().catch(() => null);
  const admin = user && (user.isAdmin || isAdminEmail(user.email));
  return (
    <header className="sticky top-0 z-30 border-b border-ink/5 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-lilac to-deep text-sm text-white">
            B
          </span>
          <span className="text-[17px]">
            Buildemics <span className="hidden font-medium text-ink/50 sm:inline">Students</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2">
          <Link href="/" className="hidden rounded-lg px-3 py-2 text-ink/70 hover:text-ink sm:block">
            Directory
          </Link>
          {admin && (
            <Link href="/admin" className="rounded-lg px-3 py-2 text-ink/70 hover:text-ink">
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link href="/dashboard" className="rounded-lg bg-spark px-4 py-2 text-white hover:bg-deep">
                My profile
              </Link>
              <form action={logout}>
                <button className="rounded-lg px-3 py-2 text-ink/60 hover:text-ink">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-ink/70 hover:text-ink">
                Log in
              </Link>
              <Link href="/signup" className="rounded-lg bg-spark px-4 py-2 text-white hover:bg-deep">
                Create profile
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-ink/5 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© {new Date().getFullYear()} Buildemics · School students doing real research with PhD mentors.</p>
        <p className="flex gap-4">
          <a href="/llms.txt" className="hover:text-spark">llms.txt</a>
          <a href="/sitemap.xml" className="hover:text-spark">Sitemap</a>
          <a href="https://www.buildemics.com" className="hover:text-spark">buildemics.com</a>
        </p>
      </div>
    </footer>
  );
}
