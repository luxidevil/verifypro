import { ReactNode } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border/40 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <ShieldCheck className="w-5 h-5 text-primary" />
            VerifyPro
          </Link>
          
          <nav className="flex items-center gap-4 text-sm font-medium">
            {user ? (
              <>
                <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
                {user.isAdmin && (
                  <Link href="/admin" className="hover:text-primary transition-colors text-primary/80">Admin</Link>
                )}
                <Button variant="ghost" size="sm" onClick={logout}>Sign Out</Button>
              </>
            ) : (
              <>
                <Link href="/login" className="hover:text-primary transition-colors">Sign In</Link>
                <Link href="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>
      
      <footer className="border-t py-8 text-center text-sm text-muted-foreground mt-auto">
        <div className="container mx-auto px-4">
          <p>© {new Date().getFullYear()} VerifyPro. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
