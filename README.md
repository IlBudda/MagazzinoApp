# MagazzinoApp — Gestionale di Magazzino

Applicazione web full-stack per la gestione del magazzino: parti, prodotti, fornitori, vendite e movimenti di stock.
Progettata per funzionare completamente in locale, senza dipendenze da servizi cloud esterni.

---

## Stack tecnologico

| Tecnologia | Versione | Note |
|---|---|---|
| Next.js | 14.2.5 | App Router, Server Actions |
| React | 19 | |
| TypeScript | 5.8 | |
| Prisma | 5.15 | ORM per PostgreSQL |
| PostgreSQL | 14+ | Database relazionale |
| NextAuth (Auth.js) | v5 beta | Autenticazione sessione |
| Tailwind CSS | 3.4 | Stile utility-first |
| Framer Motion | — | Animazioni UI |
| Recharts | — | Grafici dashboard |
| Sonner | — | Notifiche toast |
| bcryptjs | — | Hash password — **NON** usare `bcrypt` (incompatibilità Edge Runtime) |

---

## Prerequisiti

- Node.js 18+
- PostgreSQL in esecuzione localmente

---

## Setup e installazione

### 1. Clona il progetto

```bash
git clone ...
cd gabella_2-main
```

### 2. Installa le dipendenze

```bash
npm install
```

> Se riscontri errori di peer dependency (React 19 + Next.js 14), usa:
> ```bash
> npm install --legacy-peer-deps
> ```

### 3. Configura il file `.env`

Crea un file `.env` nella root del progetto con il seguente contenuto:

```env
DATABASE_URL="postgresql://tuousername@localhost:5432/magazzino_db"
AUTH_SECRET="una-stringa-random-di-almeno-32-caratteri"
NEXTAUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST=true
```

> **`AUTH_TRUST_HOST=true` è obbligatorio** per far funzionare NextAuth v5 in modalità produzione
> su ambienti non-Vercel (locale, LAN, server self-hosted). Senza questa variabile,
> la sessione restituisce errore `UntrustedHost` su `GET /api/auth/session`.

### 4. Crea il database PostgreSQL

```bash
createdb magazzino_db
```

### 5. Esegui le migration del database

```bash
npx prisma db push
```

### 6. Popola i dati di test (opzionale)

```bash
npx prisma db seed
```

### 7. Modalità sviluppo

```bash
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000)

### 8. Modalità produzione

```bash
npm run build
npm run start
```

---

## Credenziali di test

Disponibili dopo aver eseguito `npx prisma db seed`.

| Ruolo | Email | Password |
|---|---|---|
| Admin | admin@example.com | Password123! |
| Manager | manager@example.com | Password123! |
| Viewer | viewer@example.com | Password123! |

---

## Comandi utili

| Comando | Descrizione |
|---|---|
| `npm run dev` | Avvia in modalità sviluppo (porta 3000) |
| `npm run build` | Compila per produzione |
| `npm run start` | Avvia il server di produzione (porta 3000) |
| `npm run lint` | Esegue ESLint |
| `npm run db:push` | Sincronizza lo schema Prisma col database |
| `npm run db:seed` | Popola il database con dati di test |

---

## Changelog

### [Unreleased] — 2026-03-13

#### Fixed

- **Modal** (`components/ui/Modal.tsx`): La schermata di gestione stock (parti e prodotti) era
  tagliata in basso e non utilizzabile. Riscritta la logica di posizionamento: il backdrop ora funge
  da container flex centrato (`items-center justify-center`), il modal box usa `max-h-[90vh]` con
  `flex flex-col` e la zona scrollabile ha `min-h-0` per permettere a `flex-1` di ridursi
  correttamente. Aggiunto `onClick stopPropagation` sul modal box per evitare chiusure accidentali
  cliccando all'interno.

- **DataTable** (`components/ui/DataTable.tsx`): Warning React
  _"Each child in a list should have a unique key prop"_ nei casi in cui le righe non hanno campo
  `id` (es. risultati verifica in `VenditaForm`). Aggiunto fallback `key={row.id ?? rowIndex}`.

- **NextAuth produzione**: Errore `UntrustedHost` su `GET /api/auth/session` in modalità
  `npm run start`. Risolto aggiungendo `AUTH_TRUST_HOST=true` nel file `.env` (obbligatorio per
  Auth.js v5 fuori da Vercel).

- **Recharts ResponsiveContainer** (`app/(app)/dashboard/DashboardChart.tsx`): Warning
  _"width(-1) and height(-1) of chart should be greater than 0"_ al primo render. Aggiunto
  `minWidth={0}` al `ResponsiveContainer` e wrapper `div` con
  `style={{ width: '100%', height: 300, minWidth: 0 }}`.

#### Added

- **Aggiornamento stock ottimistico** (`components/ui/StockModal.tsx` +
  `components/ui/DataTableFull.tsx`): Dopo un'operazione di stock (carico / scarico / rettifica),
  il valore `quantitaDisponibile` nella riga della tabella si aggiorna immediatamente lato client
  senza ricaricare la pagina. Implementato tramite callback `onSuccess(newQty)` su `StockModal`
  e patch ottimistica di `localData` in `DataTableFull`.
