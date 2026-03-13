'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function bulkDeleteParti(ids: string[]) {
  try {
    // Check FK constraints that use onDelete:Restrict — BOM and BOMVariante
    const [bomCount, bomVCount] = await Promise.all([
      prisma.bOM.count({ where: { parteId: { in: ids } } }),
      prisma.bOMVariante.count({ where: { parteId: { in: ids } } }),
    ]);

    if (bomCount + bomVCount > 0) {
      return {
        success: false,
        error: 'Impossibile eliminare: alcune parti sono usate in distinte base. Rimuovile prima dalle distinte base.',
      };
    }

    // ParteFornitore uses onDelete:Cascade — auto-deleted by Prisma
    // MovimentoMagazzino uses onDelete:SetNull — auto-nulled by Prisma
    await prisma.parte.deleteMany({ where: { id: { in: ids } } });
    revalidatePath('/parti');
    return { success: true };
  } catch (e: any) {
    console.error('[bulkDeleteParti] error:', e);
    return { success: false, error: e.message || "Errore durante l'eliminazione multipla." };
  }
}

export async function bulkDeleteProdotti(ids: string[]) {
  try {
    // RigaVendita uses onDelete:Restrict on prodottoId AND varianteId
    const righeCount = await prisma.rigaVendita.count({
      where: {
        OR: [
          { prodottoId: { in: ids } },
          { variante: { prodottoId: { in: ids } } },
        ],
      },
    });

    if (righeCount > 0) {
      return {
        success: false,
        error: 'Alcuni prodotti hanno righe di vendita collegate. Impossibile eliminarli.',
      };
    }

    // BOM, Variante, ProdottoFornitore all use onDelete:Cascade — auto-deleted
    // MovimentoMagazzino uses onDelete:SetNull — auto-nulled
    await prisma.prodotto.deleteMany({ where: { id: { in: ids } } });
    revalidatePath('/prodotti');
    return { success: true };
  } catch (e: any) {
    console.error('[bulkDeleteProdotti] error:', e);
    return { success: false, error: e.message || "Errore durante l'eliminazione multipla." };
  }
}

export async function bulkDeleteFornitori(ids: string[]) {
  try {
    // ParteFornitore and ProdottoFornitore both use onDelete:Cascade — safe
    await prisma.fornitore.deleteMany({ where: { id: { in: ids } } });
    revalidatePath('/fornitori');
    return { success: true };
  } catch (e: any) {
    console.error('[bulkDeleteFornitori] error:', e);
    return { success: false, error: e.message || "Errore durante l'eliminazione multipla." };
  }
}

export async function bulkDeleteVendite(ids: string[]) {
  try {
    const vendite = await prisma.vendita.findMany({
      where: { id: { in: ids } },
      include: { righe: true },
    });

    await prisma.$transaction(async (tx) => {
      // Restore stock for non-annullate vendite
      for (const vendita of vendite) {
        if (!vendita.annullata) {
          for (const riga of vendita.righe) {
            if (riga.varianteId) {
              await tx.variante.update({
                where: { id: riga.varianteId },
                data: { quantitaDisponibile: { increment: riga.quantita } },
              });
            } else {
              await tx.prodotto.update({
                where: { id: riga.prodottoId },
                data: { quantitaDisponibile: { increment: riga.quantita } },
              });
            }
          }
        }
      }
      await tx.vendita.deleteMany({ where: { id: { in: ids } } });
    });

    revalidatePath('/vendite');
    revalidatePath('/prodotti');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (e: any) {
    console.error('[bulkDeleteVendite] error:', e);
    return { success: false, error: e.message || "Errore durante l'eliminazione multipla." };
  }
}

export async function bulkToggleAttivo(
  ids: string[],
  tipo: 'parti' | 'prodotti',
  attivo: boolean,
) {
  try {
    if (tipo === 'parti') {
      await prisma.parte.updateMany({ where: { id: { in: ids } }, data: { attivo } });
      revalidatePath('/parti');
    } else {
      await prisma.prodotto.updateMany({ where: { id: { in: ids } }, data: { attivo } });
      revalidatePath('/prodotti');
    }
    return { success: true };
  } catch (e: any) {
    console.error('[bulkToggleAttivo] error:', e);
    return { success: false, error: e.message || "Errore durante l'aggiornamento." };
  }
}
