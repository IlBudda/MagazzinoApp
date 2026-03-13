'use client';

import { useState } from 'react';
import { PackagePlus } from 'lucide-react';
import { StockModal } from './StockModal';

interface StockButtonProps {
  entitaId: string;
  entitaTipo: 'PARTE' | 'PRODOTTO' | 'VARIANTE';
  nomeEntita: string;
  stockAttuale: number;
  unitaMisura?: string;
}

export function StockButton(props: StockButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
        title="Gestisci stock"
      >
        <PackagePlus className="w-4 h-4" />
      </button>
      {open && <StockModal {...props} onClose={() => setOpen(false)} />}
    </>
  );
}
