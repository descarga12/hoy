import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { cn } from "@/lib/utils";
import { currentUser, logout, ensureDefaultAdmin } from "@/lib/auth";

function Brand() {
  return (
    <Link to="/" className="inline-flex items-center gap-2">
      <img
        src="https://cdn.builder.io/api/v1/image/assets%2Fbc935e2524ea4945a77bead3b9a7fa28%2F297f9ef5a3214dd7b29fe12be13c80d8?format=webp&width=800"
        alt="SBH Logo"
        className="h-8 w-8 rounded-md object-contain"
      />
      <span className="font-extrabold tracking-tight text-lg">
        QR Inventario
      </span>
    </Link>
  );
}

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <NavLink
      to={to}
      className={cn(
        "px-3 py-2 rounded-md text-sm font-medium transition-colors",
        active
          ? "bg-primary/10 text-primary"
          : "text-foreground/70 hover:text-foreground hover:bg-foreground/5",
      )}
    >
      {children}
    </NavLink>
  );
}

export default function MainLayout() {
  const nav = useNavigate();
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    ensureDefaultAdmin();
    setUser(currentUser());
  }, []);

  const onLogout = () => {
    logout();
    setUser(null);
    nav("/login");
  };

  return (
    <div className="android min-h-dvh grid grid-rows-[auto_1fr_auto] bg-background text-foreground">
      <header id="app-header" className="sticky top-0 z-40 w-full border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Brand />
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-2">
            <NavItem to="/">Inicio</NavItem>
            <NavItem to="/reportes">Reportes</NavItem>
            {user?.role === "admin" && <NavItem to="/users">Usuarios</NavItem>}
            {user ? (
              <button
                className="ml-3 text-sm px-3 py-1 rounded-md bg-destructive/10 text-destructive"
                onClick={onLogout}
              >
                Cerrar sesión
              </button>
            ) : (
              <NavLink
                to="/login"
                className="px-3 py-2 rounded-md text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-foreground/5"
              >
                Iniciar sesión
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav id="app-bottom-nav" className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 border-t md:hidden">
        <div className="max-w-3xl mx-auto flex justify-between px-6 py-2">
          <button className="flex flex-col items-center text-sm text-foreground/70" onClick={() => nav('/')}>
            <svg className="h-5 w-5 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9.5L12 3l9 6.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V9.5z"/></svg>
            Inicio
          </button>
          <button className="flex flex-col items-center text-sm text-foreground/70" onClick={() => nav('/reportes')}>
            <svg className="h-5 w-5 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h18v4H3zM3 11h18v10H3z"/></svg>
            Reportes
          </button>
          <button className="flex flex-col items-center text-sm text-foreground/70" onClick={() => nav('/?scan=1')}>
            <svg className="btn-responsive-icon mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
            Escaner
          </button>
          {user?.role === 'admin' && (
            <button className="flex flex-col items-center text-sm text-foreground/70" onClick={() => nav('/users')}>
              <svg className="h-5 w-5 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Usuarios
            </button>
          )}
          <button className="flex flex-col items-center text-sm text-foreground/70" onClick={() => nav('/login')}>
            <svg className="h-5 w-5 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            Cuenta
          </button>
        </div>
      </nav>

      <main className="relative">
        <div className="absolute inset-0 -z-10 [mask-image:radial-gradient(60%_60%_at_50%_0%,black,transparent)]">
          <div className="h-64 bg-gradient-to-b from-primary/15 to-transparent" />
        </div>
        <div className="container mx-auto py-8">
          <Outlet />
        </div>
      </main>

      <footer className="border-t bg-background/60">
        <div className="container mx-auto py-6 text-sm text-muted-foreground flex flex-col md:flex-row items-center justify-between gap-2">
          <p>
            © {new Date().getFullYear()} QR Inventario. Optimizado para lectura
            de códigos QR.
          </p>
          <p className="text-xs">Hecho con React + Tailwind</p>
        </div>
      </footer>
    </div>
  );
}
