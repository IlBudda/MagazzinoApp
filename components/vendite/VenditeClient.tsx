'use client'
import { DataTableFull } from '@/components/ui/DataTableFull'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { eliminaVendita, fastEditVendita } from '@/app/actions/vendite'
import { bulkDeleteVendite } from '@/app/actions/bulk'
import { Trash2 } from 'lucide-react'

interface VenditeClientProps {
  vendite: any[]
}

export function VenditeClient({ vendite }: VenditeClientProps) {
  return (
    <DataTableFull
      data={vendite}
      nameKey="numeroOrdine"
      columns={[
        {
          header: 'N° Ordine',
          accessor: (r: any) => (
            <Link href={`/vendite/${r.id}`} className="font-medium text-indigo-600 hover:underline">
              {r.numeroOrdine}
            </Link>
          ),
        },
        {
          header: 'Data',
          accessor: (r: any) =>
            new Date(r.data).toLocaleDateString('it-IT', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            }),
        },
        {
          header: 'Cliente',
          accessor: (r: any) => r.clienteNome || '—',
          editable: true,
          editType: 'text',
          editKey: 'clienteNome',
        },
        {
          header: 'Email',
          accessor: (r: any) => r.clienteEmail || '—',
          editable: true,
          editType: 'text',
          editKey: 'clienteEmail',
        },
        {
          header: 'Righe',
          accessor: (r: any) => r._count?.righe ?? 0,
          className: 'text-center',
        },
        {
          header: 'Totale',
          accessor: (r: any) => (
            <span className="font-semibold text-gray-900">{formatCurrency(r.totale)}</span>
          ),
        },
        {
          header: 'Creato da',
          accessor: (r: any) =>
            r.creatore ? `${r.creatore.nome} ${r.creatore.cognome}` : '—',
        },
        {
          header: 'Stato',
          accessor: (r: any) => (
            <Badge variant={r.annullata ? 'destructive' : 'success'}>
              {r.annullata ? 'Annullata' : 'Completata'}
            </Badge>
          ),
        },
      ]}
      onFastEdit={fastEditVendita}
      rowActions={[
        { type: 'view', href: (r: any) => `/vendite/${r.id}` },
        { type: 'fast-edit' },
        {
          type: 'delete',
          action: (row: any) => eliminaVendita(row.id),
        },
      ]}
      bulkActions={[
        {
          label: 'Elimina selezionati',
          icon: <Trash2 className="w-4 h-4" />,
          variant: 'danger',
          confirm:
            'Eliminare le vendite selezionate? Lo stock verrà ripristinato per le vendite non ancora annullate.',
          action: bulkDeleteVendite,
        },
      ]}
      emptyMessage="Nessuna vendita trovata con i filtri attuali."
    />
  )
}
