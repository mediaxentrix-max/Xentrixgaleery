import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

interface AccessCodeModalProps {
  isOpen: boolean;
  actionDescription?: string;
  onVerify: (code: string) => boolean;
  onClose: () => void;
}

export function AccessCodeModal({
  isOpen,
  actionDescription,
  onVerify,
  onClose,
}: AccessCodeModalProps) {
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCode('');
      setShowCode(false);
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Veuillez saisir le code d’accès.');
      return;
    }
    const ok = onVerify(code.trim());
    if (!ok) {
      setError('Code incorrect. Les modifications restent verrouillées.');
      setCode('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-code-title"
    >
      <div className="bg-zinc-950 border border-zinc-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden text-white">
        <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
              <Lock className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="access-code-title" className="font-editorial text-2xl font-medium text-white">
              Code d’accès requis
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-zinc-400 hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <p className="text-sm text-zinc-400 leading-relaxed">
            {actionDescription
              ? `Pour ${actionDescription}, saisissez le code studio afin de déverrouiller les modifications.`
              : 'La galerie est en consultation libre. Saisissez le code studio pour effectuer des modifications.'}
          </p>

          <div>
            <label
              htmlFor="studio-access-code"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Code administrateur
            </label>
            <div className="relative">
              <input
                id="studio-access-code"
                type={showCode ? 'text' : 'password'}
                autoFocus
                autoComplete="off"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Entrez le code d’accès"
                className="w-full px-3.5 py-2.5 pr-10 text-sm bg-zinc-900 text-white placeholder:text-zinc-500 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white font-mono tracking-wider"
              />
              <button
                type="button"
                onClick={() => setShowCode((v) => !v)}
                aria-label={showCode ? 'Masquer le code' : 'Afficher le code'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              >
                {showCode ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <p className="mt-2 text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium bg-white text-zinc-950 hover:bg-zinc-200 rounded-lg cursor-pointer"
            >
              Déverrouiller
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
