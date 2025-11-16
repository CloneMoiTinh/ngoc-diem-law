"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from "@/lib/supabase/client";

function Confirmation() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleConfirmation = async () => {
      const supabase = createClient();
      const code = searchParams.get('code');

      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
        router.push('/dashboard');
      }
    };

    handleConfirmation();
  }, [searchParams, router]);

  return <p className="text-gray-600">Confirming your account...</p>;
}

export default function ConfirmPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Suspense fallback={<p className="text-gray-600">Confirming your account...</p>}>
        <Confirmation />
      </Suspense>
    </div>
  );
}
