 import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { compressImageFile } from "@/lib/utils";

const STORAGE_KEY = "qr-inventory.items.v1";

export default function Item() {
  const { id } = useParams();
  const [item, setItem] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const items = JSON.parse(raw) as any[];
      setItem(items.find((it) => it.id === id) || null);
    } catch (e) {
      setItem(null);
    }
  }, [id]);

  const openCamera = () => {
    try {
      fileInputRef.current?.click();
    } catch (e) {
      console.error("Error opening camera:", e);
    }
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const results: string[] = [];
    for (const f of files) {
      try {
        const compressed = await compressImageFile(f, 1024, 0.8);
        results.push(compressed);
      } catch (err) {
        console.error("Error processing image:", err);
      }
    }

    if (results.length > 0) {
      // Update local storage
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const items = JSON.parse(raw);
        const updatedItems = items.map((it: any) =>
          it.id === id
            ? {
                ...it,
                photos: [...(it.photos || []), ...results],
                updatedAt: Date.now(),
              }
            : it
        );
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
        setItem((prev) => ({
          ...prev,
          photos: [...(prev.photos || []), ...results],
          updatedAt: Date.now(),
        }));
      }
    }

    // Clear input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold">Artículo no encontrado</h2>
        <p className="text-muted-foreground mt-2">
          Revisa que el código sea correcto.
        </p>
        <div className="mt-4">
          <Link to="/">
            <Button>Volver</Button>
          </Link>
        </div>
      </div>
    );
  }

  const qrText = `${window.location.origin}/item/${item.id}`;
  const qrSvgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(
    qrText,
  )}&format=svg`;
  const qrPngUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(
    qrText,
  )}`;

  return (
    <div className="container max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Barra de navegación superior */}
      <div className="mb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Volver al inventario
        </Link>
        <span className="text-xs bg-muted px-2 py-1 rounded-full">
          SKU: {item.sku}
        </span>
      </div>

      {/* Contenedor principal */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-4 sm:p-6">
          {/* Encabezado del artículo */}
          <div className="mb-6">
            <h3 className="text-xl sm:text-2xl font-semibold mb-2">{item.name}</h3>
            <div className="flex flex-wrap gap-3">
              <span className="inline-flex items-center text-sm bg-primary/10 text-primary px-2 py-1 rounded-md">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h10v10H7z" />
                </svg>
                Cantidad: {item.quantity}
              </span>
              {item.location && (
                <span className="inline-flex items-center text-sm bg-secondary/50 text-secondary-foreground px-2 py-1 rounded-md">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {item.location}
                </span>
              )}
            </div>
          </div>

          {/* Información adicional */}
          <div className="mb-6 grid sm:grid-cols-2 gap-4">
            {item.registeredUnidad && (
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Unidad orgánica</span>
                <p className="text-sm font-medium">{item.registeredUnidad}</p>
              </div>
            )}
            {item.registeredCargo && (
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Cargo</span>
                <p className="text-sm font-medium">{item.registeredCargo}</p>
              </div>
            )}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Registrado por</span>
              <p className="text-sm font-medium">{item.registeredName || item.registeredBy || "-"}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Última actualización</span>
              <p className="text-sm font-medium">
                {new Date(item.updatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        <div className="mt-4">
          <h4 className="text-sm font-medium mb-2">Fotos</h4>
          {item.photos && item.photos.length > 0 ? (
            <div className="w-full space-y-4">
              {/* Contador de fotos */}
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-medium">Galería de fotos</h4>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                  {item.photos.length} {item.photos.length === 1 ? 'foto' : 'fotos'}
                </span>
              </div>
              
              {/* Foto principal */}
              <div className="relative group">
                <img
                  src={item.photos[0]}
                  alt={item.name}
                  className="w-full rounded-lg object-cover h-[300px] md:h-[400px] shadow-md transform transition-transform duration-300 group-hover:scale-[1.01]"
                />
                <button
                  onClick={() => {
                    const updatedPhotos = item.photos.filter((_, index) => index !== 0);
                    // Update local storage
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (raw) {
                      const items = JSON.parse(raw);
                      const updatedItems = items.map((it: any) =>
                        it.id === id
                          ? {
                              ...it,
                              photos: updatedPhotos,
                              updatedAt: Date.now(),
                            }
                          : it
                      );
                      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
                      setItem(prev => ({...prev, photos: updatedPhotos}));
                    }
                  }}
                  className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Galería de miniaturas */}
              {item.photos.length > 1 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="h-px flex-grow bg-border"></div>
                    <span className="text-xs text-muted-foreground">Miniaturas</span>
                    <div className="h-px flex-grow bg-border"></div>
                  </div>
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-3 pb-2">
                    {item.photos.slice(1).map((p: string, i: number) => (
                      <div key={i + 1} className="relative group aspect-square overflow-hidden">
                        <img
                          src={p}
                          alt={`${item.name}-${i + 1}`}
                          className="h-full w-full rounded-md object-cover shadow-sm transition-all duration-300 cursor-pointer hover:scale-110"
                          onClick={() => {
                            // Mover esta foto a la posición principal
                            const newPhotos = [
                              p,
                              ...item.photos.slice(0, i + 1),
                              ...item.photos.slice(i + 2)
                            ];
                            // Update local storage
                            const raw = localStorage.getItem(STORAGE_KEY);
                            if (raw) {
                              const items = JSON.parse(raw);
                              const updatedItems = items.map((it: any) =>
                                it.id === id
                                  ? {
                                      ...it,
                                      photos: newPhotos,
                                      updatedAt: Date.now(),
                                    }
                                  : it
                              );
                              localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
                              setItem(prev => ({...prev, photos: newPhotos}));
                            }
                          }}
                        />
                        <button
                          onClick={() => {
                            const updatedPhotos = item.photos.filter((_, index) => index !== i + 1);
                            // Update local storage
                            const raw = localStorage.getItem(STORAGE_KEY);
                            if (raw) {
                              const items = JSON.parse(raw);
                              const updatedItems = items.map((it: any) =>
                                it.id === id
                                  ? {
                                      ...it,
                                      photos: updatedPhotos,
                                      updatedAt: Date.now(),
                                    }
                                  : it
                              );
                              localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
                              setItem(prev => ({...prev, photos: updatedPhotos}));
                            }
                          }}
                          className="absolute top-1 right-1 bg-black/50 hover:bg-black/70 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
                </div>
              )}
            </div>
          ) : (
            <div className="h-48 w-full grid place-items-center rounded-md bg-muted text-muted-foreground">
              Sin foto
            </div>
          )}
          
          {/* Botón para tomar foto */}
          <div className="mt-8 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={onFileChange}
              multiple
            />
            <div 
              className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-primary/20 rounded-xl bg-primary/5 hover:bg-primary/10 transition-all duration-300 cursor-pointer transform hover:scale-[1.02] hover:shadow-lg" 
              onClick={openCamera}>
              <div className="rounded-full bg-primary/10 p-3 mb-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-primary"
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
              </div>
              <div className="text-center">
                <h3 className="text-sm font-medium text-primary">
                  {item.photos && item.photos.length > 0 ? "Agregar más fotos" : "Tomar foto"}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {isMobile ? "Toca para abrir la cámara" : "Haz clic para seleccionar archivos"}
                </p>
              </div>
            </div>
            <div className="flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground"
                onClick={openCamera}
              >
                O selecciona desde la galería
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Panel de QR */}
      <div className="rounded-lg border bg-card p-4 sm:p-6 lg:sticky lg:top-6">
        <div className="flex flex-col items-center gap-6">
          <div className="text-center">
            <h4 className="text-sm font-medium mb-1">Código QR del artículo</h4>
            <p className="text-xs text-muted-foreground">Escanea para ver los detalles</p>
          </div>
          
          <div className="relative group">
            <img 
              src={qrSvgUrl} 
              alt={`QR ${item.sku}`} 
              className="w-56 h-56 sm:w-64 sm:h-64 rounded-lg shadow-sm transition-transform duration-300 group-hover:scale-[1.02]" 
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"></div>
          </div>

          <div className="w-full space-y-3">
            <div className="flex gap-2">
              <a href={qrPngUrl} download={`${item.sku || item.id}.png`} className="flex-1">
                <Button size="sm" className="w-full">Descargar PNG</Button>
              </a>
              <a href={qrSvgUrl} download={`${item.sku || item.id}.svg`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">Descargar SVG</Button>
              </a>
            </div>
            
            <div className="text-center">
              <span className="text-xs text-muted-foreground break-all bg-muted px-2 py-1 rounded">
                {qrText}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
