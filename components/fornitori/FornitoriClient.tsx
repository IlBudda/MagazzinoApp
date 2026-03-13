'use client';

import { DataTableFull } from '@/components/ui/DataTableFull';
import { eliminaFornitore } from '@/app/actions/fornitori';
import { bulkDeleteFornitori } from '@/app/actions/bulk';
import { fastEditFornitore } from '@/app/actions/fast-edit';
import { Trash2 } from 'lucide-react';

interface FornitoriClientProps {
  fornitori: any[];
}

export function FornitoriClient({ fornitori }: FornitoriClientProps) {
  return (
    <DataTableFull
      data={fornitori}
      nameKey="nome"
      columns={[
        {
          header: 'Nome',
          accessor: 'nome',
          editable: true,
          editKey: 'nome',
        },
        {
          header: 'Email',
          accessor: (r: any) => r.email || '-',
          editable: true,
          editType: 'text',
          editKey: 'email',
        },
        {
          header: 'Telefono',
          accessor: (r: any) => r.telefono || '-',
          editable: true,
          editType: 'text',
          editKey: 'telefono',
        },
        {
          header: 'Prodotti Forniti',
          accessor: (r: any) => r._count?.prodotti ?? 0,
          className: 'text-center',
        },
        {
          header: 'Parti Fornite',
          accessor: (r: any) => r._count?.parti ?? 0,
          className: 'text-center',
        },
      ]}
      onFastEdit={fastEditFornitore}
      rowActions={[
        { type: 'view', href: (r: any) => `/fornitori/${r.id}` },
        { type: 'edit', href: (r: any) => `/fornitori/${r.id}/modifica` },
        { type: 'fast-edit' },
        { type: 'delete', action: (row: any) => eliminaFornitore(row.id) },
      ]}
      bulkActions={[
        {
          label: 'Elimina selezionati',
          icon: <Trash2 className="w-4 h-4" />,
          variant: 'danger',
          confirm: 'Eliminare i fornitori selezionati?',
          action: bulkDeleteFornitori,
        },
      ]}
      emptyMessage="Nessun fornitore trovato con i filtri attuali."
    />
  );
}
