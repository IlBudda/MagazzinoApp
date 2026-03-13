'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Edit } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/Modal';
import { UtenteForm } from './UtenteForm';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { eliminaUtente } from '@/app/actions/utenti';
import { useRouter } from 'next/navigation';

interface UtentiClientProps {
  utenti: any[];
}

export function UtentiClient({ utenti }: UtentiClientProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUtente, setSelectedUtente] = useState<any | null>(null);

  const handleOpenModal = (utente?: any) => {
    setSelectedUtente(utente || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedUtente(null);
  };

  const handleSuccess = () => {
    handleCloseModal();
    router.refresh();
  };

  const columns = [
    {
      header: 'Nome',
      accessor: (row: any) => <span className="font-medium">{row.nome}</span>,
    },
    {
      header: 'Cognome',
      accessor: (row: any) => <span className="font-medium">{row.cognome}</span>,
    },
    {
      header: 'Email',
      accessor: (row: any) => row.email,
    },
    {
      header: 'Ruolo',
      accessor: (row: any) => (
        <Badge
          variant={
            row.ruolo === 'ADMIN' ? 'default' : row.ruolo === 'MANAGER' ? 'secondary' : 'outline'
          }
        >
          {row.ruolo}
        </Badge>
      ),
    },
    {
      header: 'Stato',
      accessor: (row: any) => (
        <Badge variant={row.attivo ? 'success' : 'destructive'}>
          {row.attivo ? 'Attivo' : 'Disattivo'}
        </Badge>
      ),
    },
    {
      header: '',
      accessor: (row: any) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-gray-500 hover:text-indigo-600"
            onClick={() => handleOpenModal(row)}
            title="Modifica"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <DeleteButton
            id={row.id}
            label="questo utente"
            action={eliminaUtente}
            onSuccess={() => router.refresh()}
          />
        </div>
      ),
      className: 'text-right',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Utenti"
        description="Visualizza e gestisci gli accessi al sistema."
        action={
          <Button
            onClick={() => handleOpenModal()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nuovo Utente
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={utenti}
        emptyMessage="Nessun utente trovato."
      />

      <Modal
        open={isModalOpen}
        onClose={handleCloseModal}
        title={selectedUtente ? 'Modifica Utente' : 'Nuovo Utente'}
      >
        <UtenteForm
          initialData={selectedUtente}
          onSuccess={handleSuccess}
          onCancel={handleCloseModal}
        />
      </Modal>
    </div>
  );
}
