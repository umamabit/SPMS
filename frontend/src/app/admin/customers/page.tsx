'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Empty, Input, Modal, PageHeader, Pagination, Panel, Spinner, Table, Td, Th } from '@/components/ui';
import type { Customer, Paged } from '@/lib/types';
import { useApi } from '@/lib/use-api';
import { CustomerForm } from './customer-form';

export default function CustomersPage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const { data, loading } = useApi<Paged<Customer>>('/customers', { q, page, pageSize: 25 });
  return (
    <>
      <PageHeader
        title="Customers"
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add customer
          </Button>
        }
      />
      <Panel padded={false}>
        <div className="border-b border-slate-200 p-3">
          <Input placeholder="Search by name, CNIC or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search customers" className="max-w-md" />
        </div>
        {loading && !data ? (
          <Spinner />
        ) : data?.items.length === 0 ? (
          <Empty title="No customers found">Customers are added here or while creating a booking.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>CNIC</Th>
                <Th>Phone</Th>
                <Th>Email</Th>
                <Th className="text-right">Bookings</Th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/admin/customers/${c.id}`} className="font-medium text-pine hover:underline">
                      {c.fullName}
                    </Link>
                  </Td>
                  <Td className="num">{c.cnic}</Td>
                  <Td>{c.phone}</Td>
                  <Td>{c.email}</Td>
                  <Td className="num text-right">{c._count?.bookings}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </Panel>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add customer" wide>
        {adding && <CustomerForm onSaved={(c) => router.push(`/admin/customers/${c.id}`)} />}
      </Modal>
    </>
  );
}
