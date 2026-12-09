import { createClient } from 'npm:@supabase/supabase-js@2'

export const supabaseUrl = Deno.env.get('SUPABASE_URL')!
export const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
export const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
export const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
export const publicClient = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

export async function requireUser(request: Request) {
  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) throw Object.assign(new Error('Sign in required.'), { status: 401 })
  const { data, error } = await publicClient.auth.getUser(authorization.slice(7))
  if (error || !data.user) throw Object.assign(new Error('Sign in required.'), { status: 401 })
  return data.user
}
