'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function fastEditParte(id: string, key: string, value: any) {
  const allowed = ['nome', 'codice', 'unitaMisura', 'quantitaMinima', 'costoUnitario'];
  if (!allowed.includes(key)) {
    return { success: false, error: 'Campo non modificabile.' };
  }
  try {
    const numericFields = ['quantitaMinima', 'costoUnitario'];
    const coerced = numericFields.includes(key) ? Number(value) : value;
    if (numericFields.includes(key) && isNaN(coerced)) {
      return { success: false, error: 'Valore numerico non valido.' };
    }
    await prisma.parte.update({ where: { id }, data: { [key]: coerced } });
    revalidatePath('/parti');
    return { success: true };
  } catch {
    return { success: false, error: 'Errore durante il salvataggio.' };
  }
}

export async function fastEditProdotto(id: string, key: string, value: any) {
  const allowed = ['nome', 'codice', 'categoria', 'prezzoVendita', 'quantitaMinima'];
  if (!allowed.includes(key)) {
    return { success: false, error: 'Campo non modificabile.' };
  }
  try {
    const numericFields = ['prezzoVendita', 'quantitaMinima'];
    const coerced = numericFields.includes(key) ? Number(value) : value;
    if (numericFields.includes(key) && isNaN(coerced)) {
      return { success: false, error: 'Valore numerico non valido.' };
    }
    await prisma.prodotto.update({ where: { id }, data: { [key]: coerced } });
    revalidatePath('/prodotti');
    return { success: true };
  } catch {
    return { success: false, error: 'Errore durante il salvataggio.' };
  }
}

export async function fastEditFornitore(id: string, key: string, value: any) {
  const allowed = ['nome', 'email', 'telefono'];
  if (!allowed.includes(key)) {
    return { success: false, error: 'Campo non modificabile.' };
  }
  try {
    await prisma.fornitore.update({ where: { id }, data: { [key]: value || null } });
    revalidatePath('/fornitori');
    return { success: true };
  } catch {
    return { success: false, error: 'Errore durante il salvataggio.' };
  }
}
