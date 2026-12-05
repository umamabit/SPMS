'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/components/portal/shell';
import { Badge, Button, Field, Input, Modal, PageHeader, Panel, Select, Spinner, Table, Td, Th } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Role, User } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function UsersPage() {
  const me = useCurrentUser();
  const { data, loading, reload } = useApi<User[]>('/users');
  const [adding, setAdding] = useState(false);
  const [resetFor, setResetFor] = useState<User | null>(null);

  async function update(u: User, patch: Partial<User>, msg: string) {
    try {
      await api(`/users/${u.id}`, { method: 'PATCH', body: patch });
      toast.success(msg);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Staff accounts"
        description="Cashiers can look up balances, collect payments and print receipts. Admins have full access."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add account
          </Button>
        }
      />
      <Panel padded={false}>
        {loading && !data ? (
          <Spinner />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Role</Th>
                <Th>Since</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data?.map((u) => (
                <tr key={u.id}>
                  <Td className="font-medium">{u.name}</Td>
                  <Td>{u.email}</Td>
                  <Td>{u.role === 'ADMIN' ? 'Admin' : 'Cashier'}</Td>
                  <Td>{formatDate(u.createdAt)}</Td>
                  <Td>{u.isActive ? <Badge tone="green">Active</Badge> : <Badge>Deactivated</Badge>}</Td>
                  <Td className="whitespace-nowrap text-right text-sm">
                    <button onClick={() => setResetFor(u)} className="mr-3 text-pine hover:underline">
                      Reset password
                    </button>
                    {u.id !== me?.id && (
                      <button onClick={() => update(u, { isActive: !u.isActive }, u.isActive ? `${u.name} deactivated` : `${u.name} reactivated`)} className={u.isActive ? 'text-red-700 hover:underline' : 'text-pine hover:underline'}>
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add staff account">
        {adding && (
          <NewUserForm
            onDone={() => {
              setAdding(false);
              reload();
            }}
          />
        )}
      </Modal>
      <Modal open={!!resetFor} onClose={() => setResetFor(null)} title={`Reset password for ${resetFor?.name ?? ''}`}>
        {resetFor && <ResetForm user={resetFor} onDone={() => setResetFor(null)} />}
      </Modal>
    </>
  );
}

function NewUserForm({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'CASHIER' as Role });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/users', { body: f });
      toast.success(`Account created for ${f.name}`);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Name">
        <Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label="Email (used to sign in)">
        <Input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </Field>
      <Field label="Temporary password" hint="At least 8 characters. Share it privately.">
        <Input required minLength={8} type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" />
      </Field>
      <Field label="Role">
        <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
          <option value="CASHIER">Cashier</option>
          <option value="ADMIN">Admin</option>
        </Select>
      </Field>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Create account
        </Button>
      </div>
    </form>
  );
}

function ResetForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/users/${user.id}/reset-password`, { body: { password } });
      toast.success('Password reset');
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="New password" hint="At least 8 characters">
        <Input required minLength={8} type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Reset password
        </Button>
      </div>
    </form>
  );
}
