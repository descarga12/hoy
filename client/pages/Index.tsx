import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import QRScanner from "@/components/qr/QRScanner";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { generateSku } from "@/lib/utils";
import { currentUser } from "@/lib/auth";
import * as api from "@/lib/api";

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  location?: string;
  qr?: string;
  photos?: string[];
  updatedAt: number;
  registeredBy?: string;
  registeredName?: string;
  registeredUnidad?: string;
  registeredCargo?: string;
}

const STORAGE_KEY = "qr-inventory.items.v1";

function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const BASE = import.meta.env.VITE_API_URL as string | undefined;

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (BASE) {
        try {
          const data = await api.list();
          if (mounted && Array.isArray(data)) setItems(data as InventoryItem[]);
          return;
        } catch (e) {
          // fallback to localStorage
          console.error("API load error:", e);
        }
      }

      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw && mounted) setItems(JSON.parse(raw));
      } catch (e) {
        console.error(e);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error(e);
    }
  }, [items]);

  const add = async (
    item: Omit<InventoryItem, "id" | "updatedAt"> & { id?: string },
  ) => {
    if (BASE) {
      try {
        const created = await api.create(item as any);
        setItems((prev) => [created as InventoryItem, ...prev]);
        return;
      } catch (e) {
        console.error("API create error:", e);
      }
    }

    const id = item.id || crypto.randomUUID();
    const newItem: InventoryItem = {
      ...(item as any),
      id,
      updatedAt: Date.now(),
    } as any;
    setItems((prev) => [newItem, ...prev]);
  };

  const update = async (id: string, patch: Partial<InventoryItem>) => {
    if (BASE) {
      try {
        const updated = await api.update(id, patch as any);
        setItems((prev) =>
          prev.map((it) =>
            it.id === id ? { ...(it as any), ...(updated as any) } : it,
          ),
        );
        return;
      } catch (e) {
        console.error("API update error:", e);
      }
    }
    setItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, ...patch, updatedAt: Date.now() } : it,
      ),
    );
  };

  const remove = async (id: string) => {
    if (BASE) {
      try {
        await api.remove(id);
        setItems((prev) => prev.filter((it) => it.id !== id));
        return;
      } catch (e) {
        console.error("API delete error:", e);
      }
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  return { items, add, update, remove };
}

function parseQR(text: string): Partial<InventoryItem> {
  try {
    const data = JSON.parse(text);
    return {
      name: data.name || data.titulo || "",
      sku: data.sku || data.codigo || data.id || text,
      location: data.location || data.ubicacion || "",
      qr: text,
    };
  } catch {
    return { sku: text, qr: text };
  }
}

export default function Index() {
  const { items, add, update, remove } = useInventory();
  const [query, setQuery] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<InventoryItem>>({ quantity: 1 });
  const [showScanner, setShowScanner] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const canSubmit = Boolean(
    (draft.name || "").trim() &&
      ((draft.photos && draft.photos.length > 0) ||
        (draft.id &&
          items.find((it) => it.id === draft.id)?.photos?.length > 0)),
  );

  const openCamera = () => {
    try {
      fileInputRef.current?.click();
    } catch (e) {}
  };

  const openAddWithCamera = () => {
    setDraft({ quantity: 1 });
    setOpen(true);
    // on mobile, wait for dialog to mount then open camera
    if (isMobile) {
      setTimeout(() => openCamera(), 400);
    }
  };

  const compressImageFile = async (
    file: File,
    maxWidth = 1024,
    quality = 0.8,
  ): Promise<string> => {
    // Use createImageBitmap when available for better memory handling
    try {
      const imageBitmap = (await (window as any).createImageBitmap)
        ? (window as any).createImageBitmap(file)
        : null;
      let width: number, height: number;
      if (imageBitmap) {
        width = imageBitmap.width;
        height = imageBitmap.height;
      } else {
        // fallback to Image
        const url = URL.createObjectURL(file);
        const img = await new Promise<HTMLImageElement>((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = url;
        });
        width = img.naturalWidth;
        height = img.naturalHeight;
        URL.revokeObjectURL(url);
      }

      const scale = Math.min(1, maxWidth / width);
      const tw = Math.round(width * scale);
      const th = Math.round(height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = tw;
      canvas.height = th;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not supported");

      if (imageBitmap) {
        ctx.drawImage(imageBitmap, 0, 0, tw, th);
        // close the bitmap if possible
        try {
          imageBitmap.close?.();
        } catch {}
      } else {
        // draw using img already loaded
        const url = URL.createObjectURL(file);
        const img = await new Promise<HTMLImageElement>((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = url;
        });
        ctx.drawImage(img, 0, 0, tw, th);
        URL.revokeObjectURL(url);
      }

      return canvas.toDataURL("image/jpeg", quality);
    } catch (e) {
      // fallback — read original as dataURL
      return await new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.readAsDataURL(file);
      });
    }
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const results: string[] = [];
    for (const f of fileArray) {
      try {
        const dataUrl = await compressImageFile(f, 1024, 0.8);
        results.push(dataUrl);
      } catch (err) {
        console.error("compress image failed", err);
      }
    }
    setDraft((d) => ({
      ...(d || {}),
      photos: [...(d?.photos || []), ...results],
    }));
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("scan") === "1") {
      setShowScanner(true);
      // remove param to avoid reopening on back/refresh
      params.delete("scan");
      navigate(
        { pathname: location.pathname, search: params.toString() },
        { replace: true },
      );
    }
  }, [location.search]);

  // badge color
  const [badgeColor, setBadgeColor] = useState<"teal" | "blue">(
    () =>
      (localStorage.getItem("registradorBadgeColor") as "teal" | "blue") ||
      "teal",
  );
  useEffect(() => {
    try {
      localStorage.setItem("registradorBadgeColor", badgeColor);
    } catch {}
  }, [badgeColor]);

  // filters
  const [filterUnidad, setFilterUnidad] = useState<string>("all");
  const [filterCargo, setFilterCargo] = useState<string>("all");
  const [filterUser, setFilterUser] = useState<string>("all");
  const [infoOpen, setInfoOpen] = useState(false);

  const isMobile = useIsMobile();

  useEffect(() => {
    if (open) setDraft((d) => ({ ...d, sku: generateSku(d.name || "") }));
  }, [open]);

  useEffect(() => {
    // when dialog opens on mobile, add class to hide header/bottom nav
    const cls = "dialog-open-mobile";
    if (typeof window === "undefined") return;
    if (open && isMobile) {
      document.documentElement.classList.add(cls);
    } else {
      document.documentElement.classList.remove(cls);
    }
    return () => document.documentElement.classList.remove(cls);
  }, [open, isMobile]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      const matchesQuery =
        !q ||
        it.name.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q) ||
        (it.location || "").toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (
        filterUnidad !== "all" &&
        (it.registeredUnidad || "") !== filterUnidad
      )
        return false;
      if (filterCargo !== "all" && (it.registeredCargo || "") !== filterCargo)
        return false;
      if (
        filterUser !== "all" &&
        (it.registeredBy || it.registeredName || "") !== filterUser
      )
        return false;
      return true;
    });
  }, [items, query, filterUnidad, filterCargo, filterUser]);

  const onScan = (text: string) => {
    setScanError(null);
    const suggestion = parseQR(text);
    const existing = items.find((it) => it.sku === suggestion.sku);
    if (existing) {
      update(existing.id, {
        quantity: Math.max(0, existing.quantity + 1),
        qr: text,
      });
    } else {
      setDraft({ quantity: 1, ...suggestion });
      setOpen(true);
    }
  };

  const submitDraft = () => {
    setAttemptedSubmit(true);
    const name = (draft.name || "").trim();
    let sku = (draft.sku || "").trim();
    const quantity = Number(draft.quantity || 0);
    if (!name) return;

    // require at least one photo for new items. If editing, allow if the existing item already has photos.
    if (!draft.photos || draft.photos.length === 0) {
      if (draft.id) {
        const self = items.find((it) => it.id === draft.id);
        if (!(self?.photos && self.photos.length > 0)) {
          return; // no photos anywhere
        }
      } else {
        return; // new item and no photos
      }
    }

    const baseSku = sku || generateSku(name);
    const existingSet = new Set(items.map((it) => it.sku));
    if (draft.id) {
      const self = items.find((it) => it.id === draft.id);
      if (self && self.sku) existingSet.delete(self.sku);
    }
    let unique = baseSku;
    let counter = 1;
    while (existingSet.has(unique)) {
      unique = `${baseSku}-${String(counter).padStart(2, "0")}`;
      counter += 1;
    }
    sku = unique;

    if (draft.id) {
      const id = draft.id as string;
      const self = items.find((it) => it.id === id);
      const patch: Partial<InventoryItem> = {
        name,
        sku,
        quantity: isNaN(quantity) ? 0 : quantity,
        location: draft.location || "",
        photos: self?.photos || draft.photos || [],
        qr: self?.qr || `${window.location.origin}/item/${id}`,
      };
      update(id, patch);
      setOpen(false);
      setDraft({ quantity: 1 });
      setAttemptedSubmit(false);
      return;
    }

    const id = crypto.randomUUID();
    const qr = `${window.location.origin}/item/${id}`;
    const registrador = currentUser();
    const newItem: InventoryItem = {
      id,
      name,
      sku,
      quantity: isNaN(quantity) ? 0 : quantity,
      location: draft.location || "",
      qr,
      photos: draft.photos || [],
      updatedAt: Date.now(),
      registeredBy: registrador?.username,
      registeredName: registrador?.name,
      registeredUnidad: registrador?.unidadOrganica,
      registeredCargo: registrador?.cargo,
    };
    add(newItem);
    setOpen(false);
    setDraft({ quantity: 1 });
    setAttemptedSubmit(false);
  };

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold truncate">
            Inventario con QR
          </h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base max-w-2xl">
            Escanea códigos QR para agregar o actualizar artículos al instante.
            También puedes buscar y editar manualmente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            className="button-material h-12 md:h-14 lg:h-16 text-sm md:text-base lg:text-lg flex-shrink-0"
            aria-label="Agregar manualmente"
            onClick={() => {
              setDraft({ quantity: 1 });
              setOpen(true);
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 md:h-6 md:w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span className="hidden md:inline">Agregar</span>
          </Button>

          <button
            onClick={() => setShowScanner((s) => !s)}
            className="inline-flex items-center gap-2 rounded-md border bg-background hover:bg-gray-50 h-12 md:h-14 lg:h-16 px-4 flex-shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 md:h-6 md:w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 10h4V6H3v4zm0 8h4v-4H3v4zM17 6v4h4V6h-4zM17 18h4v-4h-4v4z"
              />
            </svg>
            <span className="text-sm md:text-base">
              {showScanner ? "Cerrar" : "Escáner"}
            </span>
          </button>

          <div className="flex items-center gap-2 ml-auto md:ml-0">
            <button
              onClick={() => setBadgeColor("teal")}
              title="Teal"
              className={`h-8 w-8 md:h-10 md:w-10 rounded-full transition-shadow ${badgeColor === "teal" ? "ring-2 ring-offset-2 ring-teal-500" : ""} bg-teal-400 hover:ring-2 hover:ring-offset-2 hover:ring-teal-300`}
            />
            <button
              onClick={() => setBadgeColor("blue")}
              title="Blue"
              className={`h-8 w-8 md:h-10 md:w-10 rounded-full transition-shadow ${badgeColor === "blue" ? "ring-2 ring-offset-2 ring-blue-500" : ""} bg-blue-400 hover:ring-2 hover:ring-offset-2 hover:ring-blue-300`}
            />
          </div>
        </div>
      </div>

      {/* Scanner (collapsible) */}
      {showScanner && (
        <div className="mb-4">
          <Card className="p-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm text-muted-foreground">Escáner QR</div>
                <p className="text-xs text-muted-foreground">
                  Coloca el QR frente a la cámara para agregar o actualizar un
                  artículo.
                </p>
              </div>
              <div className="w-full md:w-[420px]">
                <QRScanner
                  autoStart
                  onResult={onScan}
                  onError={(e) => setScanError(e.message)}
                />
                {scanError && (
                  <div className="mt-2 text-xs text-destructive">
                    {scanError}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Search & Filters */}
      <Card className="mb-6">
        <CardHeader className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle>Inventario</CardTitle>
            
            {/* Mobile: Clear filters button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden self-end"
              onClick={() => {
                setFilterUnidad("all");
                setFilterCargo("all");
                setFilterUser("all");
                setQuery("");
              }}
            >
              Limpiar filtros
            </Button>
          </div>

          <div className="space-y-4">
            {/* Search bar */}
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
                  />
                </svg>
              </div>
              <Input
                className="pl-10 h-12 md:h-14 text-base md:text-lg w-full"
                placeholder="Buscar por nombre, código o ubicación..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <select
                value={filterUnidad}
                onChange={(e) => setFilterUnidad(e.target.value)}
                className="h-10 md:h-11 px-4 border rounded-md bg-white text-sm md:text-base flex-1 min-w-[200px]"
              >
                <option value="all">Todas las Unidades</option>
                {Array.from(
                  new Set(
                    items.map((it) => it.registeredUnidad).filter(Boolean),
                  ),
                ).map((u) => (
                  <option key={u} value={u as string}>
                    {u}
                  </option>
                ))}
              </select>

              <select
                value={filterCargo}
                onChange={(e) => setFilterCargo(e.target.value)}
                className="h-10 md:h-11 px-4 border rounded-md bg-white text-sm md:text-base flex-1 min-w-[200px]"
              >
                <option value="all">Todos los Cargos</option>
                {Array.from(
                  new Set(
                    items.map((it) => it.registeredCargo).filter(Boolean),
                  ),
                ).map((c) => (
                  <option key={c} value={c as string}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={filterUser}
                onChange={(e) => setFilterUser(e.target.value)}
                className="h-10 md:h-11 px-4 border rounded-md bg-white text-sm md:text-base flex-1 min-w-[200px]"
              >
                <option value="all">Todos los Usuarios</option>
                {Array.from(
                  new Set(
                    items
                      .map((it) => it.registeredBy || it.registeredName)
                      .filter(Boolean),
                  ),
                ).map((u) => (
                  <option key={u} value={u as string}>
                    {u}
                  </option>
                ))}
              </select>

              {/* Desktop: Action buttons */}
              <div className="hidden md:flex items-center gap-2 flex-shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setInfoOpen(true)}
                >
                  Info
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilterUnidad("all");
                    setFilterCargo("all");
                    setFilterUser("all");
                    setQuery("");
                  }}
                >
                  Limpiar
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filtered.length === 0 ? (
            <div className="text-center py-8">
              <svg
                className="mx-auto mb-4 h-16 w-16 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
              >
                <path
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 3h18v18H3z"
                />
              </svg>
              <div className="text-sm text-muted-foreground">
                No hay artículos. Escanea un QR o agrega uno manualmente.
              </div>
            </div>
          ) : (
            <ul className="divide-y">
              {filtered.map((it) => (
                <li
                  key={it.id}
                  className="py-4 space-y-3 md:space-y-0 md:grid md:grid-cols-[1fr_220px_auto] md:items-center md:gap-4"
                >
                  {/* Item Info */}
                  <div className="min-w-0">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="h-12 w-12 md:h-14 md:w-14 shrink-0 rounded-md bg-gray-100 grid place-items-center text-sm md:text-base font-semibold">
                        {(it.name || "").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-base md:text-lg truncate">
                          {it.name}
                        </div>
                        <div className="text-sm text-muted-foreground truncate mt-0.5">
                          {it.sku} • {it.location || "Sin ubicación"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Badge & User */}
                  <div className="flex items-center gap-3">
                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-md text-sm font-medium ${
                      badgeColor === 'teal' 
                        ? 'bg-teal-100 text-teal-800 ring-1 ring-teal-200' 
                        : 'bg-blue-100 text-blue-800 ring-1 ring-blue-200'
                    }`}>
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                      >
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      <span className="truncate max-w-[120px]">
                        {it.registeredUnidad || "-"}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {it.registeredName || it.registeredBy || "-"}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 justify-end">
                    {/* Quantity Controls */}
                    <div className="flex items-center gap-1 order-1 md:order-none">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-8 w-8 md:h-9 md:w-9 p-0"
                        onClick={() =>
                          update(it.id, {
                            quantity: Math.max(0, it.quantity - 1),
                          })
                        }
                      >
                        -
                      </Button>
                      <div className="w-12 md:w-14 text-center text-sm md:text-base font-semibold tabular-nums">
                        {it.quantity}
                      </div>
                      <Button
                        size="sm"
                        className="h-8 w-8 md:h-9 md:w-9 p-0"
                        onClick={() =>
                          update(it.id, { quantity: it.quantity + 1 })
                        }
                      >
                        +
                      </Button>
                    </div>

                    {/* Other Actions */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 md:h-9"
                        onClick={() => {
                          setDraft(it);
                          setOpen(true);
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 md:h-9"
                        onClick={() =>
                          navigator.clipboard.writeText(it.qr || it.sku)
                        }
                      >
                        Copiar QR
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="h-8 md:h-9"
                        onClick={() => remove(it.id)}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Info dialog */}
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ayuda - Filtros</DialogTitle>
          </DialogHeader>
          <div className="text-sm text-muted-foreground">
            Usa los filtros para reducir la lista por Unidad orgánica, Cargo o
            Usuario. El buscador permite buscar por nombre, SKU o ubicación.
          </div>
          <DialogFooter>
            <Button onClick={() => setInfoOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Floating camera FAB for mobile */}
      {isMobile && (
        <button
          onClick={openAddWithCamera}
          aria-label="Agregar y tomar foto"
          className="fixed bottom-20 right-4 z-50 md:bottom-8 md:right-8 md:h-12 md:w-12 lg:bottom-8 lg:right-8 lg:h-12 lg:w-12 flex items-center justify-center h-11 w-11 rounded-full bg-primary text-primary-foreground shadow-lg"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 7h4l3-3h4l3 3h4v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z"
            />
          </svg>
        </button>
      )}

      {/* Add / Edit dialog (same on mobile and desktop) */}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setDraft({ quantity: 1 });
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader className="items-start sm:items-center">
            <div className="flex-1">
              <DialogTitle className="text-xl md:text-2xl">
                {draft.id ? "Editar artículo" : "Agregar artículo"}
              </DialogTitle>
              <DialogDescription className="text-sm md:text-base mt-1">
                {draft.id
                  ? "Modifica los datos del artículo y guarda los cambios."
                  : "Completa los datos para registrar un nuevo artículo."}
              </DialogDescription>
            </div>

            {/* Prominent camera action: visible on mobile and desktop */}
            <div className="ml-2 mt-2 sm:mt-0">
              <Button
                variant="outline"
                size={isMobile ? "lg" : "default"}
                onClick={openCamera}
                aria-label="Tomar foto"
                className="h-10 md:h-12"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 mr-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 7h4l3-3h4l3 3h4v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z"
                  />
                </svg>
                <span className="text-base">Tomar foto</span>
              </Button>
            </div>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <Label>Nombre</Label>
              <Input
                className="h-12 md:h-14 lg:h-16 text-base md:text-lg"
                value={draft.name || ""}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, name: e.target.value }))
                }
              />
            </div>

            <div>
              <Label>SKU / Código</Label>
              <div className="flex gap-2">
                <Input
                  className="h-12 md:h-14 lg:h-16 text-base md:text-lg"
                  value={draft.sku || ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, sku: e.target.value }))
                  }
                />
                <Button
                  variant="outline"
                  onClick={() =>
                    setDraft((d) => ({ ...d, sku: generateSku(d.name || "") }))
                  }
                >
                  Generar
                </Button>
              </div>
            </div>

            <div>
              <Label>Cantidad</Label>
              <Input
                className="h-12 md:h-14 lg:h-16 text-base md:text-lg"
                type="number"
                value={String(draft.quantity ?? "")}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, quantity: Number(e.target.value) }))
                }
              />
            </div>

            <div>
              <Label>Ubicación</Label>
              <Input
                className="h-12 md:h-14 lg:h-16 text-base md:text-lg"
                value={draft.location || ""}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, location: e.target.value }))
                }
              />
            </div>

            <div>
              <Label>
                Fotos <span className="text-destructive">(requeridas)</span>
              </Label>
              <div className="flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={onFileChange}
                  multiple
                />
                <Button variant="outline" onClick={openCamera}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7h4l3-3h4l3 3h4v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z"
                    />
                  </svg>
                  Tomar fotos
                </Button>
              </div>

              {attemptedSubmit &&
                (!draft.photos || draft.photos.length === 0) && (
                  <div className="text-xs text-destructive mt-1">
                    Se requiere al menos una foto para registrar el artículo.
                  </div>
                )}

              {draft.photos && draft.photos.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {draft.photos.map((p, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <img
                        src={p}
                        alt={`foto-${idx}`}
                        className="h-20 w-20 md:h-24 md:w-24 lg:h-28 lg:w-28 rounded-md object-cover border"
                      />
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setDraft((d) => ({
                            ...(d || {}),
                            photos: (d?.photos || []).filter(
                              (_, i) => i !== idx,
                            ),
                          }))
                        }
                      >
                        Eliminar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="h-10 md:h-12 lg:h-14 text-sm md:text-base"
              onClick={() => {
                setOpen(false);
                setDraft({ quantity: 1 });
                setAttemptedSubmit(false);
              }}
            >
              Cancelar
            </Button>
            <Button
              className="h-10 md:h-12 lg:h-14 text-sm md:text-base"
              onClick={submitDraft}
              disabled={!canSubmit}
            >
              {draft.id ? "Guardar" : "Agregar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
