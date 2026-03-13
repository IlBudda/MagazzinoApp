'use client'
import { useState, useEffect } from 'react'
import { Modal } from './Modal'
import { Button } from './button'
import { Input } from './input'
import { toast } from 'sonner'
import { Loader2, AlertTriangle, CheckCircle2, Package } from 'lucide-react'
import { rettificaStock, getBOMForProdotto } from '@/app/actions/stock'

type TipoMovimento = 'CARICO' | 'SCARICO' | 'RETTIFICA'
type BOMItem = {
  parteId: string
  codice: string
  nome: string
  unitaMisura: string
  disponibile: number
  richiesta: number
  maxUnita: number
}

interface StockModalProps {
  entitaId: string
  entitaTipo: 'PARTE' | 'PRODOTTO' | 'VARIANTE'
  nomeEntita: string
  stockAttuale: number
  unitaMisura?: string
  onClose: () => void
  onSuccess?: (newQuantita: number) => void
}

export function StockModal({
  entitaId,
  entitaTipo,
  nomeEntita,
  stockAttuale,
  unitaMisura = 'pz',
  onClose,
  onSuccess,
}: StockModalProps) {
  const [tipo, setTipo] = useState<TipoMovimento>('CARICO')
  const [quantita, setQuantita] = useState('')
  const [note, setNote] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [bomData, setBomData] = useState<BOMItem[] | null>(null)
  const [bomLoading, setBomLoading] = useState(false)

  const showBOM = entitaTipo === 'PRODOTTO' && tipo === 'CARICO'

  // Load BOM when PRODOTTO + CARICO
  useEffect(() => {
    if (!showBOM) {
      setBomData(null)
      return
    }
    setBomLoading(true)
    getBOMForProdotto(entitaId)
      .then((bom) => setBomData(bom))
      .finally(() => setBomLoading(false))
  }, [showBOM, entitaId])

  const maxProducibile =
    bomData && bomData.length > 0
      ? Math.min(...bomData.map((b) => b.maxUnita))
      : null

  const quantitaNum = Number(quantita)
  const overMax = maxProducibile !== null && quantitaNum > maxProducibile

  const handleSubmit = async () => {
    if (!quantita || isNaN(quantitaNum) || quantitaNum <= 0) {
      toast.error('Inserisci una quantità valida')
      return
    }
    if (!note.trim()) {
      toast.error('La motivazione è obbligatoria')
      return
    }
    if (overMax) {
      toast.error(`Puoi produrre al massimo ${maxProducibile} unità con le parti disponibili`)
      return
    }
    setIsLoading(true)
    try {
      const result = await rettificaStock({
        tipo,
        entitaTipo,
        entitaId,
        quantita: quantitaNum,
        note,
      })
      if (result.success) {
        toast.success('Stock aggiornato con successo')
        const newQty =
          tipo === 'RETTIFICA'
            ? quantitaNum
            : tipo === 'CARICO'
            ? stockAttuale + quantitaNum
            : stockAttuale - quantitaNum
        onSuccess?.(newQty)
        onClose()
      } else {
        toast.error(result.error || 'Errore durante l\'aggiornamento')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Gestisci Stock — ${nomeEntita}`}
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Annulla
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || overMax}
            className="bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Conferma
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Stock attuale */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
          <span className="text-sm text-gray-500">Stock attuale</span>
          <span className="font-semibold text-gray-900">
            {stockAttuale} {unitaMisura}
          </span>
        </div>

        {/* Tipo movimento */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tipo operazione
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['CARICO', 'SCARICO', 'RETTIFICA'] as TipoMovimento[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipo(t)}
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                  tipo === t
                    ? t === 'CARICO'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : t === 'SCARICO'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {t === 'CARICO' ? '+ Carico' : t === 'SCARICO' ? '- Scarico' : '= Rettifica'}
              </button>
            ))}
          </div>
        </div>

        {/* BOM Section — only for PRODOTTO + CARICO */}
        {showBOM && (
          <div className="rounded-lg border border-indigo-100 bg-indigo-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-indigo-100 flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-medium text-indigo-900">
                Componenti necessari (Distinta Base)
              </span>
            </div>

            {bomLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
              </div>
            ) : bomData && bomData.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-indigo-100 bg-indigo-100/50">
                        <th className="px-4 py-2 text-left font-medium text-indigo-700">Parte</th>
                        <th className="px-4 py-2 text-right font-medium text-indigo-700">
                          x unità
                        </th>
                        <th className="px-4 py-2 text-right font-medium text-indigo-700">
                          Disponibili
                        </th>
                        <th className="px-4 py-2 text-right font-medium text-indigo-700">
                          Max prod.
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100">
                      {bomData.map((item) => {
                        const isBottleneck =
                          maxProducibile !== null && item.maxUnita === maxProducibile
                        return (
                          <tr
                            key={item.parteId}
                            className={isBottleneck ? 'bg-amber-50' : 'bg-white/60'}
                          >
                            <td className="px-4 py-2 text-gray-800">
                              <div className="font-medium">{item.nome}</div>
                              <div className="text-gray-400 font-mono">{item.codice}</div>
                            </td>
                            <td className="px-4 py-2 text-right text-gray-700">
                              {item.richiesta} {item.unitaMisura}
                            </td>
                            <td className="px-4 py-2 text-right text-gray-700">
                              {item.disponibile} {item.unitaMisura}
                            </td>
                            <td
                              className={`px-4 py-2 text-right font-semibold ${
                                isBottleneck ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {item.maxUnita === Infinity ? '∞' : item.maxUnita}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {/* Max banner */}
                <div
                  className={`flex items-center gap-2 px-4 py-3 border-t border-indigo-100 ${
                    maxProducibile === 0
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {maxProducibile === 0 ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span className="text-sm font-medium">
                    {maxProducibile === 0
                      ? 'Parti insufficienti — impossibile produrre'
                      : `Massimo producibile con le parti disponibili: ${maxProducibile} unità`}
                  </span>
                </div>
              </>
            ) : (
              <div className="px-4 py-4 text-sm text-indigo-500 text-center">
                Nessuna distinta base configurata per questo prodotto.
                <br />
                <span className="text-xs text-indigo-400">
                  Le parti non verranno scalate automaticamente.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Quantità */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Quantità
            {maxProducibile !== null && (
              <span className="ml-2 text-xs font-normal text-gray-400">
                (max {maxProducibile})
              </span>
            )}
          </label>
          <Input
            type="number"
            min={1}
            max={maxProducibile ?? undefined}
            value={quantita}
            onChange={(e) => setQuantita(e.target.value)}
            placeholder={
              tipo === 'RETTIFICA'
                ? 'Nuova quantità assoluta'
                : `Quantità da ${tipo === 'CARICO' ? 'aggiungere' : 'rimuovere'}`
            }
            className={overMax ? 'border-red-400 ring-1 ring-red-400' : ''}
          />
          {overMax && (
            <p className="mt-1 text-xs text-red-500">
              Superi il massimo producibile ({maxProducibile} unità)
            </p>
          )}
        </div>

        {/* Motivazione */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Motivazione <span className="text-red-500">*</span>
          </label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es. Produzione settimanale, rettifica inventario..."
          />
        </div>
      </div>
    </Modal>
  )
}
