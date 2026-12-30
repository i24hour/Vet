export function AuthCard({ title, subtitle, children, wide }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="relative">
      <div className="grid-lines absolute inset-x-0 top-0 h-64 bg-navy" aria-hidden />
      <div className={`relative mx-auto px-4 py-12 sm:py-16 ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="rise card p-6 sm:p-9">
          <h1 className="text-3xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
