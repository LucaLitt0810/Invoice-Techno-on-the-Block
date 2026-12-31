import Image from 'next/image';
import Link from 'next/link';
import AmbientBackground from '@/components/ui/AmbientBackground';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <AmbientBackground />
      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="border-b border-border/20">
          <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
            <Link href="/" className="group flex items-center gap-3" aria-label="Techno on the Block home">
              <span className="flex h-11 w-11 items-center justify-center overflow-hidden border border-border/20 bg-black">
                <Image
                  src="/assets/logo/totb-mark.webp"
                  alt=""
                  width={44}
                  height={44}
                  priority
                  className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-75"
                />
              </span>
              <span>
                <span className="block text-[11px] font-black uppercase tracking-[0.18em] text-foreground">
                  Techno on the Block
                </span>
                <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                  Workspace / Operations
                </span>
              </span>
            </Link>
            <div className="hidden items-center gap-3 sm:flex">
              <span className="h-1.5 w-1.5 bg-accent" />
              <span className="eyebrow">Private access</span>
            </div>
          </div>
        </header>

        <main className="flex flex-1 items-center px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-20 xl:gap-28">
            <section className="hidden lg:block" aria-label="Workspace introduction">
              <div className="flex items-center gap-3">
                <span className="h-px w-10 bg-accent" />
                <p className="eyebrow">TOTB / Workspace 01</p>
              </div>
              <h1 className="mt-8 max-w-2xl font-display text-[clamp(3.5rem,6vw,6.5rem)] font-black uppercase leading-[0.86] tracking-[-0.06em] text-foreground">
                The business<br />
                <span className="text-muted-foreground">behind the</span><br />
                block.
              </h1>
              <p className="mt-8 max-w-md text-sm leading-7 text-muted-foreground">
                A focused workspace for the operations behind Techno on the Block. Built for clear numbers, fast decisions and the next event.
              </p>
              <div className="mt-12 grid max-w-md grid-cols-2 border-y border-border/20">
                <div className="border-r border-border/20 py-5 pr-6">
                  <p className="eyebrow text-foreground">01 / Operations</p>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">One collective. One system.</p>
                </div>
                <div className="py-5 pl-6">
                  <p className="eyebrow text-foreground">02 / Finance</p>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">Every detail accounted for.</p>
                </div>
              </div>
            </section>

            <section className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
              {children}
            </section>
          </div>
        </main>

        <footer className="border-t border-border/20">
          <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
            <p className="eyebrow">Techno on the Block / Basel</p>
            <p className="hidden font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:block">
              Independent by design
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
