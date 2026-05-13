// Auth route group layout. No topbar, no sidebar — just a centered card on
// the surface background. Used by /login per
// docs/business/textual-design-fieldman-1.md.
export default function AuthLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
