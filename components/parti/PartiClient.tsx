'use client';

import { DataTableFull } from '@/components/ui/DataTableFull';
import { StockBadge } from '@/components/ui/StockBadge';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';
import { eliminaParte } from '@/app/actions/parti';
import { bulkDeleteParti, bulkToggleAttivo } from '@/app/actions/bulk';
import { fastEditParte } from '@/app/actions/fast-edit';
import { Trash2, ToggleLeft, ToggleRight } from 'lucide-react';

interface PartiClientProps {
  parti: any[];
}

export function PartiClient({ parti }: PartiClientProps) {
  return (
    <DataTableFull
      data={parti}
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
          header: 'U.M.',
          accessor: 'unitaMisura',
          editable: true,
          editKey: 'unitaMisura',
        },
        {
          header: 'Disponibile',
          accessor: (r: any) => (
            <span className="font-semibold text-gray-900">
              {r.quantitaDisponibile}
            </span>
          ),
        },
        {
          header: 'Min.',
          accessor: 'quantitaMinima',
          editable: true,
          editType: 'number',
          editKey: 'quantitaMinima',
        },
        {
          header: 'Costo',
          accessor: (r: any) =>
            r.costoUnitario ? formatCurrency(r.costoUnitario) : '-',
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
          header: 'Stato',
          accessor: (r: any) => (
            <Badge variant={r.attivo ? 'success' : 'secondary'}>
              {r.attivo ? 'Attivo' : 'Inattivo'}
            </Badge>
          ),
        },
      ]}
      onFastEdit={fastEditParte}
      rowActions={[
        {
          type: 'stock',
          stockProps: (r: any) => ({
            entitaTipo: 'PARTE',
            stockAttuale: r.quantitaDisponibile,
            unitaMisura: r.unitaMisura,
          }),
        },
        { type: 'view', href: (r: any) => `/parti/${r.id}` },
        { type: 'edit', href: (r: any) => `/parti/${r.id}/modifica` },
        { type: 'fast-edit' },
        { type: 'delete', action: (row: any) => eliminaParte(row.id) },
      ]}
      bulkActions={[
        {
          label: 'Attiva',
          icon: <ToggleRight className="w-4 h-4" />,
          action: (ids) => bulkToggleAttivo(ids, 'parti', true),
        },
        {
          label: 'Disattiva',
          icon: <ToggleLeft className="w-4 h-4" />,
          action: (ids) => bulkToggleAttivo(ids, 'parti', false),
        },
        {
          label: 'Elimina selezionati',
          icon: <Trash2 className="w-4 h-4" />,
          variant: 'danger',
          confirm: 'Eliminare le parti selezionate?',
          action: bulkDeleteParti,
        },
      ]}
      emptyMessage="Nessuna parte trovata con i filtri attuali."
    />
  );
}
