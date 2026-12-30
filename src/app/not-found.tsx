import Link from "next/link";
import { Logo } from "@/components/ui";
export default function NotFound() {
  return (
    <main id="main" className="on-dark grid-lines grid min-h-dvh place-items-center bg-navy px-6 text-center text-white/75">
      <div className="flex flex-col items-center">
        <Logo />
        <p className="mt-12 font-serif text-7xl text-gold">404</p>
        <h1 className="mt-4 text-3xl font-semibold">We could not find that page</h1>
        <p className="mt-3">The page may have moved or is no longer available.</p>
        <div className="mt-8 flex gap-3"><Link href="/" className="btn btn-primary">Go home</Link><Link href="/courses" className="btn btn-ghost">Browse courses</Link></div>
      </div>
    </main>
  );
}
