import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ensureDefaultAdmin, login, currentUser } from "@/lib/auth";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const nav = useNavigate();

  useEffect(() => {
    ensureDefaultAdmin();
    const u = currentUser();
    if (u) nav("/");
  }, []);

  const onSubmit = async (e: any) => {
    e.preventDefault();
    try {
      login(username.trim(), password);
      nav("/");
    } catch (err: any) {
      setError(err.message || "Error");
    }
  };

  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState<string | null>(null);

  const setThemeColor = (c: "teal" | "blue") => {
    try {
      localStorage.setItem("registradorBadgeColor", c);
    } catch {}
  };

  const sendForgot = async () => {
    setForgotStatus(null);
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Error");
      setForgotStatus(
        data.simulated
          ? `Enlace simulado: ${data.resetUrl}`
          : "Se envió el correo para restablecer la contraseña.",
      );
    } catch (err: any) {
      setForgotStatus(err.message || "Error al enviar");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md bg-card p-6 rounded-lg shadow-md">
        <div className="flex flex-col items-center mb-4">
          <img
            src="https://cdn.builder.io/api/v1/image/assets%2F56f3aa128c2e4a258f1f76d29be670c7%2F8ec500485ce84f68a73692a4b858e7b4?format=webp&width=800"
            alt="Logo"
            className="h-14 w-14 object-contain mb-2"
          />
          <h2 className="text-2xl font-bold text-center">Iniciar sesión</h2>
        </div>

        <form onSubmit={onSubmit} className="grid gap-3">
          <Input
            placeholder="Usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Input
            placeholder="Contraseña"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <div className="text-destructive text-sm">{error}</div>}

          <div className="flex justify-between items-center mt-1">
            <button
              type="button"
              className="text-sm text-primary underline"
              onClick={() => {
                setForgotModalOpen(true);
                setForgotEmail("");
                setForgotStatus(null);
              }}
            >
              ¿Olvidaste tu contraseña?
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                title="Tema teal"
                onClick={() => setThemeColor("teal")}
                className="h-8 w-8 rounded-full bg-teal-400"
              />
              <button
                type="button"
                title="Tema blue"
                onClick={() => setThemeColor("blue")}
                className="h-8 w-8 rounded-full bg-blue-400"
              />
            </div>
          </div>

          {forgotStatus && (
            <div className="text-sm text-muted-foreground">{forgotStatus}</div>
          )}

          <div className="flex gap-2 mt-2">
            <Button className="w-full" type="submit">
              Entrar
            </Button>
          </div>
        </form>

        {/* Forgot modal simple implementation */}
        {forgotModalOpen && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
            <div className="w-full max-w-md bg-card p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold mb-2">
                Restablecer contraseña
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                Ingresa tu correo y te enviaremos un enlace para restablecer la
                contraseña.
              </p>
              <Input
                placeholder="Correo electrónico"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />
              <div className="flex items-center gap-2 mt-3">
                <Button
                  onClick={() => {
                    setForgotModalOpen(false);
                    setForgotStatus(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button onClick={sendForgot} disabled={!forgotEmail}>
                  Enviar
                </Button>
              </div>
              {forgotStatus && (
                <div className="mt-2 text-sm text-muted-foreground">
                  {forgotStatus}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
