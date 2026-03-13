import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { startOfMonth, endOfMonth, startOfDay, endOfDay, subDays, format } from 'date-fns';
import { it } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { StockBadge } from '@/components/ui/StockBadge';
import { Badge } from '@/components/ui/badge';
import { Package, Boxes, ShoppingCart, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { DashboardChart } from './DashboardChart';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const now = new Date();

  // KPI Data
  const [prodottiCount, partiCount, venditeOggi, venditeMese] = await Promise.all([
    prisma.prodotto.count(),
    prisma.parte.count(),
    prisma.vendita.aggregate({
      where: {
        data: { gte: startOfDay(now), lte: endOfDay(now) },
        annullata: false,
      },
      _count: { id: true },
      _sum: { totale: true },
    }),
    prisma.vendita.aggregate({
      where: {
        data: { gte: startOfMonth(now), lte: endOfMonth(now) },
        annullata: false,
      },
      _count: { id: true },
      _sum: { totale: true },
    }),
  ]);

  // Stock alerts
  const [tuttiProdotti, tutteVarianti, tutteParti] = await Promise.all([
    prisma.prodotto.findMany({
      select: { id: true, codice: true, nome: true, quantitaDisponibile: true, quantitaMinima: true },
    }),
    prisma.variante.findMany({
      include: { prodotto: { select: { codice: true, nome: true } } },
    }),
    prisma.parte.findMany({
      select: { id: true, codice: true, nome: true, quantitaDisponibile: true, quantitaMinima: true },
    }),
  ]);

  const prodottiAlert = tuttiProdotti.filter((p) => p.quantitaDisponibile <= p.quantitaMinima * 1.2);
  const variantiAlert = tutteVarianti.filter((v) => v.quantitaDisponibile <= v.quantitaMinima * 1.2);
  const partiAlert = tutteParti.filter((p) => p.quantitaDisponibile <= p.quantitaMinima * 1.2);

  const allAlerts = [
    ...prodottiAlert.map((p) => ({ ...p, tipo: 'PRODOTTO' as const })),
    ...variantiAlert.map((v) => ({
      id: v.id,
      codice: v.sku,
      nome: `${v.prodotto.nome} — ${v.nome}`,
      quantitaDisponibile: v.quantitaDisponibile,
      quantitaMinima: v.quantitaMinima,
      tipo: 'VARIANTE' as const,
    })),
    ...partiAlert.map((p) => ({ ...p, tipo: 'PARTE' as const })),
  ].sort(
    (a, b) =>
      a.quantitaDisponibile / a.quantitaMinima - b.quantitaDisponibile / b.quantitaMinima
  );

  const criticalAlertsCount = allAlerts.filter((a) => a.quantitaDisponibile <= a.quantitaMinima).length;

  // Last 10 sales
  const ultimeVendite = await prisma.vendita.findMany({
    take: 10,
    orderBy: { data: 'desc' },
  });

  // 30-day chart data
  const thirtyDaysAgo = subDays(now, 30);
  const vendite30Giorni = await prisma.vendita.findMany({
    where: {
      data: { gte: startOfDay(thirtyDaysAgo) },
      annullata: false,
    },
    select: { data: true, totale: true },
  });

  const chartDataMap = new Map<string, { date: string; totale: number }>();
  for (let i = 0; i < 30; i++) {
    const d = subDays(now, 29 - i);
    chartDataMap.set(format(d, 'yyyy-MM-dd'), {
      date: format(d, 'dd MMM', { locale: it }),
      totale: 0,
    });
  }
  vendite30Giorni.forEach((v) => {
    const key = format(v.data, 'yyyy-MM-dd');
    const current = chartDataMap.get(key);
    if (current) chartDataMap.set(key, { ...current, totale: current.totale + v.totale });
  });

  const chartData = Array.from(chartDataMap.values());

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Panoramica del magazzino e delle vendite."
      />

      {/* KPI Grid — 4 columns */}
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Prodotti a magazzino" value={prodottiCount} icon={Package} />
        <StatCard title="Parti a magazzino" value={partiCount} icon={Boxes} />
        <StatCard
          title="Vendite oggi"
          value={formatCurrency(venditeOggi._sum.totale || 0)}
          subtitle={`${venditeOggi._count.id} ordini`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Vendite questo mese"
          value={formatCurrency(venditeMese._sum.totale || 0)}
          subtitle={`${venditeMese._count.id} ordini`}
          icon={TrendingUp}
        />
      </div>

      {/* Alert banner */}
      {allAlerts.length === 0 ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center text-emerald-800">
          <CheckCircle2 className="w-5 h-5 mr-3 text-emerald-600 shrink-0" />
          <span className="font-medium">Magazzino nella norma. Nessun elemento in esaurimento.</span>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div
            className={`px-6 py-4 border-b flex items-center justify-between ${
              criticalAlertsCount > 0
                ? 'bg-red-50 border-red-100'
                : 'bg-amber-50 border-amber-100'
            }`}
          >
            <div className="flex items-center">
              <AlertTriangle
                className={`w-5 h-5 mr-3 ${criticalAlertsCount > 0 ? 'text-red-600' : 'text-amber-600'}`}
              />
              <h3 className={`font-semibold ${criticalAlertsCount > 0 ? 'text-red-900' : 'text-amber-900'}`}>
                Alert Magazzino
              </h3>
            </div>
            <Badge variant={criticalAlertsCount > 0 ? 'destructive' : 'warning'}>
              {allAlerts.length} elementi da controllare
            </Badge>
          </div>
          <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Codice</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nome</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Stato</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {allAlerts.map((alert) => (
                  <tr key={`${alert.tipo}-${alert.id}`} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {alert.tipo}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">{alert.codice}</td>
                    <td className="px-6 py-4 text-gray-900 font-medium">{alert.nome}</td>
                    <td className="px-6 py-4 text-right">
                      <StockBadge
                        disponibile={alert.quantitaDisponibile}
                        minima={alert.quantitaMinima}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bottom 2-col grid: Chart (2/3) + Last sales (1/3) */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart — 2/3 width */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-6">Andamento Vendite (ultimi 30 giorni)</h2>
          <DashboardChart data={chartData} />
        </div>

        {/* Last 10 sales — 1/3 width */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-base font-semibold text-gray-900">Ultime 10 Vendite</h2>
          </div>
          {ultimeVendite.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-400 text-sm">
              Nessuna vendita registrata.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {ultimeVendite.map((v) => (
                <div key={v.id} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="min-w-0">
                    <Link
                      href={`/vendite/${v.id}`}
                      className="text-sm font-medium text-indigo-600 hover:underline truncate block"
                    >
                      {v.numeroOrdine}
                    </Link>
                    <p className="text-xs text-gray-500 mt-0.5">{v.clienteNome || '—'}</p>
                  </div>
                  <div className="ml-4 shrink-0 text-right">
                    <p className="text-sm font-semibold text-gray-900">{formatCurrency(v.totale)}</p>
                    <Badge
                      variant={v.annullata ? 'destructive' : 'success'}
                      className="mt-0.5 text-xs"
                    >
                      {v.annullata ? 'Annullata' : 'Completata'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
