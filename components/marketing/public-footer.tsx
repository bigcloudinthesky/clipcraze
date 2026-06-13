import Link from "next/link";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Platform",
    links: [
      { href: "/campaigns", label: "Browse Campaigns" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "mailto:support@clipcraze.site", label: "Contact" },
      { href: "https://discord.gg/JdXM26tU", label: "Discord" },
    ],
  },
  {
    title: "Get started",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/login", label: "Create account" },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-dark-border bg-dark-bg">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 py-14 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500">
              <span className="font-display text-sm tracking-widest text-white">CC</span>
            </div>
            <span className="font-display text-lg tracking-[.2em] text-white">CLIPCRAZE</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-dark-muted">
            The performance-driven clipping network. Create viral short-form content for top brands
            and get paid for every verified view.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[2px] text-dark-dim">
              {col.title}
            </h3>
            <ul className="space-y-2.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-dark-muted transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-dark-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-dark-dim sm:flex-row">
          <p>© {new Date().getFullYear()} ClipCraze. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/about" className="hover:text-dark-muted">
              Terms
            </Link>
            <Link href="/about" className="hover:text-dark-muted">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
