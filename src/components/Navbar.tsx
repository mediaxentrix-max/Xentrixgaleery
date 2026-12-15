import { Lock, Menu, MoreVertical, Plus, Unlock, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ActiveView } from '../types/gallery';

interface NavbarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onOpenUpload: () => void;
  onOpenNewEvent?: () => void;
  hasActiveEvent: boolean;
  isEditUnlocked: boolean;
  onToggleEditLock: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  onOpenUpload,
  onOpenNewEvent,
  hasActiveEvent,
  isEditUnlocked,
  onToggleEditLock,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const navItems: Array<{ id: ActiveView; label: string; disabled?: boolean }> = [
    { id: 'events', label: 'Évènements' },
    { id: 'gallery', label: 'Galerie active', disabled: !hasActiveEvent },
    { id: 'favorites', label: 'Ma sélection', disabled: !hasActiveEvent },
    { id: 'backup', label: 'Sauvegarde' },
  ];

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const handleSelect = (id: ActiveView) => {
    onNavigate(id);
    setMobileOpen(false);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#050505]/95 backdrop-blur-sm border-b border-zinc-800/80">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('events')}
          className="font-editorial text-2xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded"
        >
          Xentrix Galeery
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => handleSelect(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded ${
                  isActive
                    ? 'text-white border-b border-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Three-dots options menu on the right + Mobile nav toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Options de galerie"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="p-2.5 text-zinc-300 hover:text-white hover:bg-zinc-900 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <MoreVertical className="w-5 h-5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Actions studio"
                className="absolute right-0 mt-2 w-56 bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl py-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenUpload();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-white hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 text-zinc-300" aria-hidden="true" />
                  <span>Importer des photos</span>
                </button>

                {onOpenNewEvent && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenNewEvent();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                    <span>Nouvel évènement</span>
                  </button>
                )}

                <div className="my-1 border-t border-zinc-800/80" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleEditLock();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isEditUnlocked ? (
                    <>
                      <Lock className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                      <span>Verrouiller l’édition</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                      <span>Déverrouiller l’édition</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 text-zinc-300 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-[#050505] px-5 py-3 flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => handleSelect(item.id)}
              className={`text-left py-2.5 px-2 text-sm font-medium rounded-md transition-colors disabled:opacity-35 ${
                activeView === item.id
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
