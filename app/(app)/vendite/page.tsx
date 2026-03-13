import { prisma } from '@/lib/prisma';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { FilterBar } from '@/components/ui/FilterBar';
import { VenditeClient } from '@/components/vendite/VenditeClient';

export const dynamic = 'force-dynamic';

export default async function VenditePage({
  searchParams,
}: {
  searchParams: { q?: string; stato?: string };
}) {
  const q = searchParams.q || '';
  const stato = searchParams.stato || 'tutti';

  const vendite = await prisma.vendita.findMany({
    where: {
      OR: [
        { numeroOrdine: { contains: q, mode: 'insensitive' } },
        { clienteNome: { contains: q, mode: 'insensitive' } },
      ],
      ...(stato === 'attive' ? { annullata: false } : {}),
      ...(stato === 'annullate' ? { annullata: true } : {}),
    },
    include: {
      _count: {
        select: { righe: true },
      },
      creatore: {
        select: { nome: true, cognome: true },
      },
    },
    orderBy: { data: 'desc' },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendite"
        description="Visualizza e registra le vendite."
        action={
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white">
            <Link href="/vendite/nuova">
              <Plus className="mr-2 h-4 w-4" />
              Nuova Vendita
            </Link>
          </Button>
        }
      />

      {/* FilterBar is a 'use client' component — onChange handlers not allowed in Server Components */}
      <FilterBar
        searchPlaceholder="Cerca per n° ordine o cliente..."
        defaultSearch={q}
        defaultSelect={stato}
        selectOptions={[
          { value: 'tutti', label: 'Tutti gli stati' },
          { value: 'attive', label: 'Attive' },
          { value: 'annullate', label: 'Annullate' },
        ]}
      />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <VenditeClient vendite={vendite} />
      </div>
    </div>
  );
}
