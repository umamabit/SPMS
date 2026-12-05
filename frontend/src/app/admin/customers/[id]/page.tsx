'use client';

import Link from 'next/link';
import { use, useState } from 'react';
import { Button, Dl, ErrorNote, Modal, PageHeader, Panel, Spinner, StatusBadge, Table, Td, Th } from '@/components/ui';
import { formatDate, formatPKR } from '@/lib/format';
import type { Customer } from '@/lib/types';
import { useApi } from '@/lib/use-api';
import { CustomerForm } from '../customer-form';

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: c, error, loading, reload } = useApi<Customer>(`/customers/${id}`);
  const [editing, setEditing] = useState(false);
  if (loading && !c) return <Spinner />;
  if (error || !c) return <ErrorNote message={error ?? 'Customer not found'} />;
  return (
    <>
      <PageHeader
        title={c.fullName}
        description={`CNIC ${c.cnic}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit details
            </Button>
            <Link href="/admin/bookings/new">
              <Button>New booking</Button>
            </Link>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Panel title="Details">
          <Dl
            items={[
              ['Phone', c.phone],
              ['Email', c.email],
              ['Address', c.address],
              ['Nominee', c.nomineeName],
              ['Nominee CNIC', c.nomineeCnic],
              ['Relation', c.nomineeRelation],
            ]}
          />
        </Panel>
        <Panel title="Bookings" padded={false}>
          {!c.bookings?.length ? (
            <p className="p-4 text-sm text-slate-500">No bookings yet.</p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Booking</Th>
                  <Th>Plot</Th>
                  <Th>Date</Th>
                  <Th className="text-right">Net price</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {c.bookings.map((b) => (
                  <tr key={b.id}>
                    <Td>
                      <Link href={`/admin/bookings/${b.id}`} className="text-pine hover:underline">
                        {b.bookingNo}
                      </Link>
                    </Td>
                    <Td>
                      {b.plot.plotNumber}, {b.plot.block.phase.name}
                    </Td>
                    <Td>{formatDate(b.createdAt)}</Td>
                    <Td className="num text-right">{formatPKR(b.netAmount)}</Td>
                    <Td>
                      <StatusBadge status={b.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      </div>
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit customer" wide>
        {editing && (
          <CustomerForm
            customer={c}
            onSaved={() => {
              setEditing(false);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}
