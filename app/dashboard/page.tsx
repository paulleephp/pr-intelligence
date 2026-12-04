import Link from "next/link";
import { CARD, PAGE_WRAP } from "@/app/components/_lib/surfaces";
import { Footer } from "@/app/components/Footer";
import { Header } from "@/app/components/Header";

export default function Dashboard() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className={`flex-1 py-12 ${PAGE_WRAP}`}>
        <div className="space-y-6 text-center">
          <h1 className="font-bold font-display text-3xl md:text-4xl">Dashboard</h1>
          <p className="mx-auto max-w-2xl text-secondary">
            Welcome to the PR Intelligence dashboard. Navigate back to analyze pull requests.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-control bg-cta px-8 py-3 font-semibold text-cta-text transition-colors hover:bg-cta-hover"
          >
            Analyze a Pull Request
          </Link>
        </div>

        <QuickTips />
      </main>

      <Footer />
    </div>
  );
}

function QuickTips() {
  return (
    <div className="mt-12 grid gap-6 md:grid-cols-3">
      <TipCard title="Supported PR URLs">
        <code className="block rounded-inset bg-inset px-3 py-2 text-secondary text-sm">
          https://github.com/owner/repo/pull/123
        </code>
      </TipCard>

      <TipCard title="What to Expect">
        <ul className="space-y-1 text-secondary text-sm">
          <li>• PR metadata & labels</li>
          <li>• Changed files list</li>
          <li>• Code analysis insights</li>
        </ul>
      </TipCard>

      <TipCard title="API Documentation">
        <p className="text-secondary text-sm">
          Coming soon: Full API docs, rate limit handling, and caching strategies.
        </p>
      </TipCard>
    </div>
  );
}

interface TipCardProps {
  title: string;
  children: React.ReactNode;
}

function TipCard({ title, children }: TipCardProps) {
  return (
    <div className={CARD}>
      <h3 className="mb-2 font-display font-semibold text-lg">{title}</h3>
      {children}
    </div>
  );
}
