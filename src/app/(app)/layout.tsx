import { TopBar } from "@/components/app-shell/topbar";

// Authenticated app route group layout. Topbar across the top, content fills
// the rest. The full role-aware sidebar lands in FE-S1-01 once the auth
// context exposes the current role; Sprint 0 ships only the inline endpoint
// tester + the single "→ Work Orders Ongoing" jump-off from the login page,
// so the sidebar would be empty noise right now.
export default function AppLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
