import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const PASSCODE_STORAGE_KEY = 'kor-study-passcode-v1';
const REQUIRED_PASSCODE = (import.meta.env.VITE_PASSCODE ?? '').trim();

export function isPasscodeUnlocked(): boolean {
  if (!REQUIRED_PASSCODE) return true;
  try {
    return localStorage.getItem(PASSCODE_STORAGE_KEY) === REQUIRED_PASSCODE;
  } catch {
    return false;
  }
}

interface PasscodeGateProps {
  onUnlock: () => void;
}

export function PasscodeGate({ onUnlock }: PasscodeGateProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() === REQUIRED_PASSCODE) {
      try {
        localStorage.setItem(PASSCODE_STORAGE_KEY, REQUIRED_PASSCODE);
      } catch {
        // Ignore storage errors
      }
      setError(false);
      onUnlock();
    } else {
      setError(true);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle className="text-xl">تعلّم الكورية</CardTitle>
            <CardDescription>أدخل كلمة المرور لبدء الدراسة.</CardDescription>
          </CardHeader>
          <CardContent className="mt-4 flex flex-col gap-3">
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              autoFocus
              placeholder="كلمة المرور"
              aria-invalid={error}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(false);
              }}
            />
            {error && (
              <p className="text-sm text-destructive">كلمة المرور غير صحيحة.</p>
            )}
            <Button type="submit" className="w-full">
              دخول
            </Button>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
