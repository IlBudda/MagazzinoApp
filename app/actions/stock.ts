'use server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const rettificaSchema = z.object({
  tipo: z.enum(['CARICO', 'SCARICO', 'RETTIFICA']),
  entitaTipo: z.enum(['PARTE', 'PRODOTTO', 'VARIANTE']),
  entitaId: z.string().min(1),
  quantita: z.coerce.number().positive('La quantità deve essere positiva'),
  note: z.string().min(1, 'La motivazione è obbligatoria'),
})

// NEW: returns BOM with current part availability for a product
export async function getBOMForProdotto(prodottoId: string) {
  const bom = await prisma.bOM.findMany({
    where: { prodottoId },
    include: {
      parte: {
        select: {
          id: true,
          codice: true,
          nome: true,
          quantitaDisponibile: true,
          unitaMisura: true,
        },
      },
    },
  })
  return bom.map((item) => ({
    parteId: item.parteId,
    codice: item.parte.codice,
    nome: item.parte.nome,
    unitaMisura: item.parte.unitaMisura,
    disponibile: item.parte.quantitaDisponibile,
    richiesta: item.quantitaRichiesta,
    // max this part allows
    maxUnita: item.quantitaRichiesta > 0
      ? Math.floor(item.parte.quantitaDisponibile / item.quantitaRichiesta)
      : Infinity,
  }))
}

export async function rettificaStock(data: z.infer<typeof rettificaSchema>) {
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: 'Non autorizzato' }

  try {
    const parsed = rettificaSchema.parse(data)

    // ── PRODOTTO CARICO: BOM-aware ──────────────────────────────────────
    if (parsed.entitaTipo === 'PRODOTTO' && parsed.tipo === 'CARICO') {
      const bom = await prisma.bOM.findMany({
        where: { prodottoId: parsed.entitaId },
        include: { parte: true },
      })

      // If the product has a BOM, validate and subtract parts
      if (bom.length > 0) {
        for (const item of bom) {
          const needed = item.quantitaRichiesta * parsed.quantita
          if (item.parte.quantitaDisponibile < needed) {
            return {
              success: false,
              error: `Parti insufficienti: "${item.parte.nome}" — disponibili ${item.parte.quantitaDisponibile} ${item.parte.unitaMisura}, necessarie ${needed} ${item.parte.unitaMisura}.`,
            }
          }
        }

        await prisma.$transaction(async (tx) => {
          const prodotto = await tx.prodotto.findUnique({ where: { id: parsed.entitaId } })
          if (!prodotto) throw new Error('Prodotto non trovato')

          // Subtract parts
          for (const item of bom) {
            const needed = item.quantitaRichiesta * parsed.quantita
            const before = item.parte.quantitaDisponibile
            await tx.parte.update({
              where: { id: item.parteId },
              data: { quantitaDisponibile: { decrement: needed } },
            })
            await tx.movimentoMagazzino.create({
              data: {
                tipo: 'SCARICO',
                parteId: item.parteId,
                quantita: needed,
                quantitaPrecedente: before,
                quantitaSuccessiva: before - needed,
                note: `Consumo BOM: produzione ${parsed.quantita}x ${prodotto.nome} — ${parsed.note}`,
                creatoDaId: session.user!.id!,
              },
            })
          }

          // Add product stock
          const qPrecedente = prodotto.quantitaDisponibile
          const qSuccessiva = qPrecedente + parsed.quantita
          await tx.prodotto.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: { increment: parsed.quantita }, updatedAt: new Date() },
          })
          await tx.movimentoMagazzino.create({
            data: {
              tipo: 'CARICO',
              prodottoId: parsed.entitaId,
              quantita: parsed.quantita,
              quantitaPrecedente: qPrecedente,
              quantitaSuccessiva: qSuccessiva,
              note: parsed.note,
              creatoDaId: session.user!.id!,
            },
          })
        })

        revalidatePath('/parti')
        revalidatePath('/prodotti')
        revalidatePath('/dashboard')
        return { success: true }
      }
      // Product has NO BOM → fall through to standard logic below
    }

    // ── STANDARD logic (PARTE, VARIANTE, PRODOTTO senza BOM, SCARICO, RETTIFICA) ──
    const delta = parsed.tipo === 'SCARICO' ? -parsed.quantita : parsed.quantita

    await prisma.$transaction(async (tx) => {
      let qPrecedente = 0
      let qSuccessiva = 0

      if (parsed.entitaTipo === 'PARTE') {
        const parte = await tx.parte.findUnique({ where: { id: parsed.entitaId } })
        if (!parte) throw new Error('Parte non trovata')
        qPrecedente = parte.quantitaDisponibile
        if (parsed.tipo === 'RETTIFICA') {
          qSuccessiva = parsed.quantita
          await tx.parte.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: parsed.quantita, updatedAt: new Date() },
          })
        } else {
          qSuccessiva = qPrecedente + delta
          await tx.parte.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: { increment: delta }, updatedAt: new Date() },
          })
        }
        await tx.movimentoMagazzino.create({
          data: {
            tipo: parsed.tipo,
            parteId: parsed.entitaId,
            quantita: parsed.quantita,
            quantitaPrecedente: qPrecedente,
            quantitaSuccessiva: qSuccessiva,
            note: parsed.note,
            creatoDaId: session.user!.id!,
          },
        })
      } else if (parsed.entitaTipo === 'VARIANTE') {
        const variante = await tx.variante.findUnique({ where: { id: parsed.entitaId } })
        if (!variante) throw new Error('Variante non trovata')
        qPrecedente = variante.quantitaDisponibile
        if (parsed.tipo === 'RETTIFICA') {
          qSuccessiva = parsed.quantita
          await tx.variante.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: parsed.quantita },
          })
        } else {
          qSuccessiva = qPrecedente + delta
          await tx.variante.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: { increment: delta } },
          })
        }
        await tx.movimentoMagazzino.create({
          data: {
            tipo: parsed.tipo,
            varianteId: parsed.entitaId,
            quantita: parsed.quantita,
            quantitaPrecedente: qPrecedente,
            quantitaSuccessiva: qSuccessiva,
            note: parsed.note,
            creatoDaId: session.user!.id!,
          },
        })
      } else {
        // PRODOTTO: no BOM, or SCARICO/RETTIFICA
        const prodotto = await tx.prodotto.findUnique({ where: { id: parsed.entitaId } })
        if (!prodotto) throw new Error('Prodotto non trovato')
        qPrecedente = prodotto.quantitaDisponibile
        if (parsed.tipo === 'RETTIFICA') {
          qSuccessiva = parsed.quantita
          await tx.prodotto.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: parsed.quantita, updatedAt: new Date() },
          })
        } else {
          qSuccessiva = qPrecedente + delta
          await tx.prodotto.update({
            where: { id: parsed.entitaId },
            data: { quantitaDisponibile: { increment: delta }, updatedAt: new Date() },
          })
        }
        await tx.movimentoMagazzino.create({
          data: {
            tipo: parsed.tipo,
            prodottoId: parsed.entitaId,
            quantita: parsed.quantita,
            quantitaPrecedente: qPrecedente,
            quantitaSuccessiva: qSuccessiva,
            note: parsed.note,
            creatoDaId: session.user!.id!,
          },
        })
      }
    })

    revalidatePath('/parti')
    revalidatePath('/prodotti')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message || 'Errore durante la rettifica.' }
  }
}
