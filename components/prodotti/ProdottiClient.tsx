'use client';

import { DataTableFull } from '@/components/ui/DataTableFull';
import { StockBadge } from '@/components/ui/StockBadge';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';
import { eliminaProdotto } from '@/app/actions/prodotti';
import { bulkDeleteProdotti, bulkToggleAttivo } from '@/app/actions/bulk';
import { fastEditProdotto } from '@/app/actions/fast-edit';
import { Trash2, ToggleLeft, ToggleRight } from 'lucide-react';

interface ProdottiClientProps {
  prodotti: any[];
}

export function ProdottiClient({ prodotti }: ProdottiClientProps) {
  return (
    <DataTableFull
      data={prodotti}
      nameKey="nome"
      columns={[
        {
          header: 'Codice',
          accessor: 'codice',
          editable: true,
          editKey: 'codice',
        },
        {
          header: 'Nome',
          accessor: 'nome',
          editable: true,
          editKey: 'nome',
        },
        {
          header: 'Categoria',
          accessor: 'categoria',
          editable: true,
          editKey: 'categoria',
        },
        {
          header: 'Prezzo',
          accessor: (r: any) => (
            <span className="font-medium">{formatCurrency(r.prezzoVendita)}</span>
          ),
          editable: true,
          editType: 'number',
          editKey: 'prezzoVendita',
        },
        {
          header: 'Giacenza',
          accessor: (r: any) => (
            <StockBadge
              disponibile={r.quantitaDisponibile}
              minima={r.quantitaMinima}
            />
          ),
        },
        {
          header: 'Varianti',
          accessor: (r: any) =>
            r._count?.varianti > 0 ? (
              <Badge variant="secondary">{r._count.varianti} varianti</Badge>
            ) : (
              <span className="text-gray-400">-</span>
            ),
        },
        {
          header: 'Stato',
          accessor: (r: any) => (
            <Badge variant={r.attivo ? 'success' : 'secondary'}>
              {r.attivo ? 'Attivo' : 'Inattivo'}
            </Badge>
          ),
        },
      ]}
      onFastEdit={fastEditProdotto}
      rowActions={[
        {
          type: 'stock',
          stockProps: (r: any) => ({
            entitaTipo: 'PRODOTTO',
            stockAttuale: r.quantitaDisponibile,
            unitaMisura: 'pz',
          }),
        },
        { type: 'view', href: (r: any) => `/prodotti/${r.id}` },
        { type: 'edit', href: (r: any) => `/prodotti/${r.id}/modifica` },
        { type: 'fast-edit' },
        { type: 'delete', action: (row: any) => eliminaProdotto(row.id) },
      ]}
      bulkActions={[
        {
          label: 'Attiva',
          icon: <ToggleRight className="w-4 h-4" />,
          action: (ids) => bulkToggleAttivo(ids, 'prodotti', true),
        },
        {
          label: 'Disattiva',
          icon: <ToggleLeft className="w-4 h-4" />,
          action: (ids) => bulkToggleAttivo(ids, 'prodotti', false),
        },
        {
          label: 'Elimina selezionati',
          icon: <Trash2 className="w-4 h-4" />,
          variant: 'danger',
          confirm: 'Eliminare i prodotti selezionati?',
          action: bulkDeleteProdotti,
        },
      ]}
      emptyMessage="Nessun prodotto trovato con i filtri attuali."
    />
  );
}
