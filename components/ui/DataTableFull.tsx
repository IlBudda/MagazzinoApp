'use client';

import { useState, useCallback } from 'react';
import {
  Trash2, Edit, Zap, PackagePlus, Eye, Loader2,
  Check, X, Square, CheckSquare, MinusSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { StockModal } from './StockModal';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ColumnDef<T = any> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  className?: string;
  editable?: boolean;            // enables double-click fast-edit
  editType?: 'text' | 'number' | 'select';
  editOptions?: { value: string; label: string }[];
  editKey?: string;              // prisma field key (defaults to accessor if string)
}

export interface BulkAction {
  label: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'danger';
  action: (ids: string[]) => Promise<{ success: boolean; error?: string }>;
  confirm?: string;
}

export interface RowAction<T> {
  type: 'view' | 'edit' | 'fast-edit' | 'stock' | 'delete' | 'custom';
  href?: (row: T) => string;
  icon?: React.ReactNode;
  label?: string;
  action?: (row: T) => Promise<{ success: boolean; error?: string }>;
  stockProps?: (row: T) => {
    entitaTipo: 'PARTE' | 'PRODOTTO' | 'VARIANTE';
    stockAttuale: number;
    unitaMisura?: string;
  };
}

interface DataTableFullProps<T extends { id: string }> {
  data: T[];
  columns: ColumnDef<T>[];
  rowActions?: RowAction<T>[];
  bulkActions?: BulkAction[];
  onFastEdit?: (id: string, key: string, value: any) => Promise<{ success: boolean; error?: string }>;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  // Used in StockButtonInline to derive a display name — we use the first string-valued column
  nameKey?: keyof T;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getCellValue<T>(row: T, col: ColumnDef<T>): React.ReactNode {
  if (typeof col.accessor === 'function') return col.accessor(row);
  return String((row as any)[col.accessor] ?? '');
}

// ─── StockButtonInline ────────────────────────────────────────────────────────
// No router or window.location — stock values refresh on next full page load.

interface StockButtonInlineProps<T extends { id: string }> {
  row: T;
  stockProps: {
    entitaTipo: 'PARTE' | 'PRODOTTO' | 'VARIANTE';
    stockAttuale: number;
    unitaMisura?: string;
  };
  nomeEntita: string;
  onStockUpdate: (newQty: number) => void;
}

function StockButtonInline<T extends { id: string }>({
  row,
  stockProps,
  nomeEntita,
  onStockUpdate,
}: StockButtonInlineProps<T>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
        title="Gestisci stock"
      >
        <PackagePlus className="w-4 h-4" />
      </button>
      {open && (
        <StockModal
          entitaId={row.id}
          entitaTipo={stockProps.entitaTipo}
          nomeEntita={nomeEntita}
          stockAttuale={stockProps.stockAttuale}
          unitaMisura={stockProps.unitaMisura}
          onSuccess={(newQty) => {
            onStockUpdate(newQty)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function DataTableFull<T extends { id: string }>({
  data,
  columns,
  rowActions = [],
  bulkActions = [],
  onFastEdit,
  emptyMessage = 'Nessun elemento trovato',
  emptyIcon,
  nameKey,
}: DataTableFullProps<T>) {
  // Manual loading state — useTransition does NOT support async callbacks in React 18 / Next.js 14
  const [isPending, setIsPending] = useState(false);

  // Optimistic local data — all mutations update this directly; no router or window reload needed.
  // NO useEffect to sync from parent — revalidatePath would overwrite our optimistic state.
  // When user navigates away and back, component remounts → useState(data) reinits with fresh data.
  const [localData, setLocalData] = useState<T[]>(data);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingCell, setEditingCell] = useState<{ rowId: string; key: string } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState<BulkAction | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // ── Selection ──────────────────────────────────────────────────────────────
  const allSelected = localData.length > 0 && selected.size === localData.length;
  const someSelected = selected.size > 0 && !allSelected;

  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(localData.map((r) => r.id)));
  };

  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  // ── Fast edit ──────────────────────────────────────────────────────────────
  const startEdit = (row: T, col: ColumnDef<T>) => {
    const key = col.editKey || (col.accessor as string);
    setEditingCell({ rowId: row.id, key });
    setEditValue(String((row as any)[key] ?? ''));
  };

  const commitEdit = useCallback(async () => {
    if (!editingCell || !onFastEdit) return;
    setIsPending(true);
    try {
      const result = await onFastEdit(editingCell.rowId, editingCell.key, editValue);
      if (result.success) {
        toast.success('Aggiornato');
        // Optimistically update the cell value in local state
        setLocalData((prev) =>
          prev.map((r) => {
            if (r.id !== editingCell.rowId) return r;
            return { ...r, [editingCell.key]: editValue };
          })
        );
      } else {
        toast.error(result.error || 'Errore durante il salvataggio');
      }
    } finally {
      setIsPending(false);
      setEditingCell(null);
    }
  }, [editingCell, editValue, onFastEdit]);

  // ── Single delete ──────────────────────────────────────────────────────────
  const handleDelete = async (row: T, action: RowAction<T>) => {
    if (!action.action) return;
    setPendingDeleteId(row.id);
    setIsPending(true);
    try {
      const result = await action.action(row);
      if (result && result.success) {
        toast.success('Eliminato con successo');
        setDeleteConfirm(null);
        // Optimistically remove the row from local state
        setLocalData((prev) => prev.filter((r) => r.id !== row.id));
        // Remove from selection if it was selected
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(row.id);
          return next;
        });
      } else {
        toast.error(result?.error || "Errore durante l'eliminazione");
        setDeleteConfirm(null);
      }
    } catch (err) {
      console.error('[DataTableFull] handleDelete error:', err);
      toast.error("Errore durante l'eliminazione");
      setDeleteConfirm(null);
    } finally {
      setPendingDeleteId(null);
      setIsPending(false);
    }
  };

  // ── Bulk action ────────────────────────────────────────────────────────────
  const handleBulkAction = async (bulk: BulkAction) => {
    setIsPending(true);
    try {
      const ids = Array.from(selected);
      const result = await bulk.action(ids);
      if (result && result.success) {
        toast.success(`Operazione completata su ${ids.length} element${ids.length === 1 ? 'o' : 'i'}`);
        // Only remove rows for destructive (danger) actions like bulk delete;
        // non-destructive actions (e.g. toggle attivo) keep rows in place
        if (bulk.variant === 'danger') {
          setLocalData((prev) => prev.filter((r) => !ids.includes(r.id)));
        }
        setSelected(new Set());
        setBulkConfirm(null);
      } else {
        toast.error(result?.error || 'Errore');
        setBulkConfirm(null);
      }
    } catch (err) {
      console.error('[DataTableFull] handleBulkAction error:', err);
      toast.error('Errore durante l\'operazione');
      setBulkConfirm(null);
    } finally {
      setIsPending(false);
    }
  };

  // ── Derive display name for StockButtonInline ──────────────────────────────
  const getRowName = (row: T): string => {
    if (nameKey) return String((row as any)[nameKey] ?? '');
    // fall back to first string-returning column
    for (const col of columns) {
      if (typeof col.accessor === 'string') {
        const v = (row as any)[col.accessor];
        if (typeof v === 'string') return v;
      }
    }
    return row.id;
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative">

      {/* ── Bulk action toolbar ───────────────────────────────────────────── */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-6 py-3 bg-indigo-50 border-b border-indigo-200">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-indigo-900">
              {selected.size} {selected.size === 1 ? 'elemento selezionato' : 'elementi selezionati'}
            </span>
          </div>

          <div className="flex items-center gap-2 ml-4 flex-wrap">
            {bulkActions.map((bulk, i) => (
              <button
                key={i}
                disabled={isPending}
                onClick={() => (bulk.confirm ? setBulkConfirm(bulk) : handleBulkAction(bulk))}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50
                  ${bulk.variant === 'danger'
                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                    : 'bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  }`}
              >
                {bulk.icon}
                {bulk.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSelected(new Set())}
            className="ml-auto text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" /> Deseleziona
          </button>
        </div>
      )}

      {/* ── Bulk confirm dialog ───────────────────────────────────────────── */}
      {bulkConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setBulkConfirm(null)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-gray-900 mb-2">{bulkConfirm.confirm}</h3>
            <p className="text-sm text-gray-500 mb-4">
              Questa operazione verrà eseguita su{' '}
              <span className="font-medium text-gray-700">{selected.size}</span>{' '}
              element{selected.size === 1 ? 'o' : 'i'}.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setBulkConfirm(null)}
                disabled={isPending}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Annulla
              </button>
              <button
                disabled={isPending}
                onClick={() => handleBulkAction(bulkConfirm)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Conferma
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Table ─────────────────────────────────────────────────────────── */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {/* Checkbox header */}
              <th className="pl-4 pr-2 py-3 w-10">
                <button
                  onClick={toggleAll}
                  className="flex items-center justify-center w-5 h-5"
                  title={allSelected ? 'Deseleziona tutti' : 'Seleziona tutti'}
                >
                  {allSelected ? (
                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                  ) : someSelected ? (
                    <MinusSquare className="w-4 h-4 text-indigo-400" />
                  ) : (
                    <Square className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </th>

              {columns.map((col, i) => (
                <th
                  key={i}
                  className={`px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}

              {rowActions.length > 0 && (
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Azioni
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {localData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (rowActions.length > 0 ? 2 : 1)} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-3 text-gray-400">
                    {emptyIcon && <div className="opacity-30 scale-150">{emptyIcon}</div>}
                    <p className="text-sm">{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              localData.map((row) => (
                <tr
                  key={row.id}
                  className={`transition-colors hover:bg-gray-50/80 ${selected.has(row.id) ? 'bg-indigo-50/40' : ''}`}
                >
                  {/* Checkbox cell */}
                  <td className="pl-4 pr-2 py-3">
                    <button
                      onClick={() => toggleRow(row.id)}
                      className="flex items-center justify-center w-5 h-5"
                    >
                      {selected.has(row.id) ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-300 hover:text-gray-500" />
                      )}
                    </button>
                  </td>

                  {/* Data cells */}
                  {columns.map((col, i) => {
                    const key = col.editKey || (typeof col.accessor === 'string' ? col.accessor : '');
                    const isEditing = !!key && editingCell?.rowId === row.id && editingCell?.key === key;

                    return (
                      <td key={i} className={`px-4 py-3 ${col.className || ''}`}>
                        {isEditing ? (
                          /* ── Inline edit input ── */
                          <div className="flex items-center gap-1 min-w-0">
                            {col.editType === 'select' ? (
                              <select
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="w-full px-2 py-1 text-sm border border-indigo-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              >
                                {col.editOptions?.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                autoFocus
                                type={col.editType || 'text'}
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEdit();
                                  if (e.key === 'Escape') setEditingCell(null);
                                }}
                                className="w-full min-w-0 px-2 py-1 text-sm border border-indigo-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            )}
                            <button
                              onClick={commitEdit}
                              disabled={isPending}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors shrink-0"
                              title="Salva (Enter)"
                            >
                              {isPending ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => setEditingCell(null)}
                              disabled={isPending}
                              className="p-1 text-gray-400 hover:bg-gray-100 rounded transition-colors shrink-0"
                              title="Annulla (Esc)"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          /* ── Display value ── */
                          <div
                            className={
                              col.editable && key
                                ? 'cursor-pointer -mx-1 px-1 rounded group flex items-center gap-1 hover:bg-indigo-50 transition-colors'
                                : ''
                            }
                            onDoubleClick={() => col.editable && key && startEdit(row, col)}
                            title={col.editable && key ? 'Doppio click per modificare' : undefined}
                          >
                            {getCellValue(row, col)}
                            {col.editable && key && (
                              <Zap className="w-3 h-3 text-indigo-300 opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" />
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}

                  {/* Row actions */}
                  {rowActions.length > 0 && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        {rowActions.map((action, i) => {
                          if (action.type === 'view' && action.href) {
                            return (
                              <Link
                                key={i}
                                href={action.href(row)}
                                className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Visualizza"
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                            );
                          }

                          if (action.type === 'edit' && action.href) {
                            return (
                              <Link
                                key={i}
                                href={action.href(row)}
                                className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Modifica"
                              >
                                <Edit className="w-4 h-4" />
                              </Link>
                            );
                          }

                          if (action.type === 'fast-edit') {
                            const firstEditable = columns.find((c) => c.editable);
                            return (
                              <button
                                key={i}
                                onClick={() => firstEditable && startEdit(row, firstEditable)}
                                disabled={isPending}
                                className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                                title="Modifica rapida (oppure doppio click su un campo)"
                              >
                                <Zap className="w-4 h-4" />
                              </button>
                            );
                          }

                          if (action.type === 'stock' && action.stockProps) {
                            const sp = action.stockProps(row);
                            return (
                              <StockButtonInline
                                key={i}
                                row={row}
                                stockProps={sp}
                                nomeEntita={getRowName(row)}
                                onStockUpdate={(newQty) => {
                                  setLocalData((prev) =>
                                    prev.map((r) =>
                                      r.id !== row.id
                                        ? r
                                        : { ...r, quantitaDisponibile: newQty }
                                    )
                                  )
                                }}
                              />
                            );
                          }

                          if (action.type === 'delete' && action.action) {
                            const isThisRowDeleting = isPending && pendingDeleteId === row.id;
                            const isConfirming = deleteConfirm === row.id;

                            if (isConfirming) {
                              return (
                                <div key={i} className="flex items-center gap-1 pl-1">
                                  <span className="text-xs text-gray-500 whitespace-nowrap">
                                    Sicuro?
                                  </span>
                                  <button
                                    disabled={isThisRowDeleting}
                                    onClick={() => handleDelete(row, action)}
                                    className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 flex items-center gap-1 transition-colors"
                                  >
                                    {isThisRowDeleting && (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    )}
                                    Sì
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirm(null)}
                                    disabled={isThisRowDeleting}
                                    className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                  >
                                    No
                                  </button>
                                </div>
                              );
                            }

                            return (
                              <button
                                key={i}
                                onClick={() => setDeleteConfirm(row.id)}
                                disabled={isPending}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                title="Elimina"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            );
                          }

                          // custom action with icon + onClick
                          if (action.type === 'custom' && action.action && action.icon) {
                            return (
                              <button
                                key={i}
                                onClick={() => action.action!(row)}
                                disabled={isPending}
                                className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50"
                                title={action.label}
                              >
                                {action.icon}
                              </button>
                            );
                          }

                          return null;
                        })}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
