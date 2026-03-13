'use client';

import { useState, useTransition } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface DeleteButtonProps {
  id: string;
  label: string; // es. "questa parte"
  action: (id: string) => Promise<{ success: boolean; error?: string }>;
  redirectTo?: string; // se vuoi redirect dopo delete
  onSuccess?: () => void;
}

export function DeleteButton({ id, label, action, redirectTo, onSuccess }: DeleteButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const result = await action(id);
      if (result.success) {
        toast.success('Eliminato con successo');
        onSuccess?.();
        if (redirectTo) window.location.href = redirectTo;
      } else {
        toast.error(result.error || "Errore durante l'eliminazione");
        setShowConfirm(false);
      }
    });
  };

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500">Eliminare {label}?</span>
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 flex items-center gap-1"
        >
          {isPending && <Loader2 className="w-3 h-3 animate-spin" />}
          Sì
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          disabled={isPending}
          className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
      title={`Elimina ${label}`}
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
