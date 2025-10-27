import { useNavigate, useLocation } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updatePassword } from "@/lib/auth";
import { useState, useEffect } from "react";

export default function ResetPassword() {
  const nav = useNavigate();
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const token = params.get("token") || "";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    // token present? for demo we accept any token
    if (!token) {
      setError("Token inválido o faltante");
    }
  }, [token]);

  const onSubmit = (e: any) => {
    e.preventDefault();
    setError(null);
    if (!username) return setError("Ingrese el usuario");
    if (!password) return setError("Ingrese la nueva contraseña");
    if (password !== confirm) return setError("Las contraseñas no coinciden");

    try {
      updatePassword(username.trim(), password);
      setOk(true);
      setTimeout(() => nav("/login"), 1500);
    } catch (err: any) {
      setError(err.message || "Error al actualizar");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md bg-card p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-4 text-center">
          Restablecer contraseña
        </h2>
        {error && <div className="text-destructive mb-2">{error}</div>}
        {ok ? (
          <div className="text-sm text-muted-foreground">
            Contraseña actualizada. Redirigiendo al login...
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-3">
            <Input
              placeholder="Usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <Input
              placeholder="Nueva contraseña"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Input
              placeholder="Confirmar contraseña"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <div className="flex gap-2 mt-2">
              <Button type="submit" className="w-full">
                Actualizar
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
