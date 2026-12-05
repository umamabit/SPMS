'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { PasswordInput } from '@/components/password-input';
import { Button, ErrorNote, Field, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { safeNext } from '@/lib/safe-next';
import type { User } from '@/lib/types';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await api<{ user: User }>('/auth/login', { body: { email, password } });
      const next = safeNext(params.get('next'));
      const home = user.role === 'ADMIN' ? '/admin' : '/cashier';
      router.replace(next && (user.role === 'ADMIN' || !next.startsWith('/admin')) ? next : home);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setShowPassword(false); // don't leave a password on screen after a failed attempt
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorNote message={error} />}
      <Field label="Email">
        <Input type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <PasswordInput autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} visible={showPassword} onVisibleChange={setShowPassword} />
      </Field>
      <Button type="submit" className="w-full" loading={loading}>
        Sign in
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-field px-4">
      <div className="w-full max-w-sm">
        <Link href="/" aria-label="Royal Orchard home">
          <Logo />
        </Link>
        <p className="mt-4 text-sm text-slate-600">Staff sign in for the sales office and cash counter.</p>
        <div className="mt-6 rounded-lg border border-line bg-white p-6">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
