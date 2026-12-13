import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function getSupabaseServerKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && getSupabaseServerKey()
  );
}

export async function createSupabaseServerClient() {
  const key = getSupabaseServerKey();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component where cookie mutation isn't allowed
          }
        },
      },
    }
  );
}
