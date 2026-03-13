import { prisma } from '@/lib/prisma';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { FilterBar } from '@/components/ui/FilterBar';
import { PartiClient } from '@/components/parti/PartiClient';

export const dynamic = 'force-dynamic';

export default async function PartiPage({
  searchParams,
}: {
  searchParams: { q?: string; stato?: string };
}) {
  const q = searchParams.q || '';
  const stato = searchParams.stato || 'tutti';

  const parti = await prisma.parte.findMany({
    where: {
      OR: [
        { codice: { contains: q, mode: 'insensitive' } },
        { nome: { contains: q, mode: 'insensitive' } },
      ],
    },
    orderBy: { nome: 'asc' },
    include: {
      _count: { select: { fornitori: true, movimenti: true } },
    },
  });

  const filteredParti = parti.filter((p) => {
    if (stato === 'tutti' || stato === '') return true;
    const ratio = p.quantitaDisponibile / (p.quantitaMinima || 1);
    if (stato === 'critico') return ratio <= 1;
    if (stato === 'attenzione') return ratio > 1 && ratio <= 1.2;
    if (stato === 'regolare') return ratio > 1.2;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parti e Componenti"
        description="Gestisci l'anagrafica delle parti e dei componenti di magazzino."
        action={
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white">
            <Link href="/parti/nuova">
              <Plus className="mr-2 h-4 w-4" />
              Nuova Parte
            </Link>
          </Button>
        }
      />

      {/* FilterBar is a 'use client' component — onChange handlers not allowed in Server Components */}
      <FilterBar
        searchPlaceholder="Cerca per codice o nome..."
        defaultSearch={q}
        defaultSelect={stato}
        selectOptions={[
          { value: 'tutti', label: 'Tutti gli stati' },
          { value: 'critico', label: 'Critico' },
          { value: 'attenzione', label: 'Attenzione' },
          { value: 'regolare', label: 'Regolare' },
        ]}
      />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <PartiClient parti={filteredParti} />
      </div>
    </div>
  );
}
