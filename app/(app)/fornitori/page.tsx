import { prisma } from '@/lib/prisma';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { FilterBar } from '@/components/ui/FilterBar';
import { FornitoriClient } from '@/components/fornitori/FornitoriClient';

export const dynamic = 'force-dynamic';

export default async function FornitoriPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = searchParams.q || '';

  const fornitori = await prisma.fornitore.findMany({
    where: {
      OR: [
        { nome: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ],
    },
    include: {
      _count: {
        select: { prodotti: true, parti: true },
      },
    },
    orderBy: { nome: 'asc' },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fornitori"
        description="Gestisci i fornitori di parti e prodotti."
        action={
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white">
            <Link href="/fornitori/nuovo">
              <Plus className="mr-2 h-4 w-4" />
              Nuovo Fornitore
            </Link>
          </Button>
        }
      />

      <FilterBar
        searchPlaceholder="Cerca per nome o email..."
        defaultSearch={q}
      />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <FornitoriClient fornitori={fornitori} />
      </div>
    </div>
  );
}
