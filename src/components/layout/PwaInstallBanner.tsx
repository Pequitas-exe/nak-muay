import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { usePwaInstall } from '@/hooks/usePwaInstall';

export function PwaInstallBanner() {
  const {
    canInstallNative,
    isIosSafariPromptable,
    isStandalone,
    dismissed,
    promptInstall,
    dismiss,
  } = usePwaInstall();

  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (isStandalone || dismissed) return null;
  if (!canInstallNative && !isIosSafariPromptable) return null;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary-red/30 bg-surface px-4 py-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/icons/icon-192.png"
            alt="App NAK MUAY"
            className="h-10 w-10 rounded-xl object-cover border border-border shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-text-primary">
              Instala NAK MUAY en tu dispositivo
            </p>
            <p className="text-[11px] text-text-secondary">
              {canInstallNative
                ? 'Accede más rápido a pantalla completa como aplicación nativa.'
                : 'En iPhone Safari: agrega la app a tu pantalla de inicio.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canInstallNative ? (
            <Button size="sm" onClick={() => void promptInstall()}>
              <Download className="h-3.5 w-3.5" />
              Instalar app
            </Button>
          ) : (
            <Button size="sm" onClick={() => setIosGuideOpen(true)}>
              <Smartphone className="h-3.5 w-3.5" />
              Cómo instalar en iPhone
            </Button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Ocultar aviso de instalación"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Modal
        open={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        title="Instalar NAK MUAY en iPhone"
        description="Sigue estos 3 pasos desde Safari para usarla como aplicación independiente:"
        maxWidthClass="max-w-md"
      >
        <ol className="space-y-4 text-sm text-text-secondary">
          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-red/20 text-xs font-bold text-primary-red">
              1
            </span>
            <div>
              <p className="font-semibold text-text-primary flex items-center gap-1.5">
                Toca el botón Compartir <Share className="h-4 w-4 text-primary-red" />
              </p>
              <p className="text-xs mt-0.5">
                Está en la barra inferior de Safari (cuadrado con flecha hacia arriba).
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-red/20 text-xs font-bold text-primary-red">
              2
            </span>
            <div>
              <p className="font-semibold text-text-primary flex items-center gap-1.5">
                Selecciona &ldquo;Agregar a inicio&rdquo;{' '}
                <PlusSquare className="h-4 w-4 text-primary-red" />
              </p>
              <p className="text-xs mt-0.5">
                Desliza hacia abajo en el menú de compartir hasta encontrar la opción.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-red/20 text-xs font-bold text-primary-red">
              3
            </span>
            <div>
              <p className="font-semibold text-text-primary">Toca &ldquo;Agregar&rdquo;</p>
              <p className="text-xs mt-0.5">
                El ícono oficial de NAK MUAY aparecerá en tu pantalla de inicio en modo pantalla completa.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-6 flex justify-end">
          <Button onClick={() => setIosGuideOpen(false)}>Entendido</Button>
        </div>
      </Modal>
    </>
  );
}
