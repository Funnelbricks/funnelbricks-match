import { createBrowserClient } from '@supabase/ssr'
import { demoClient } from './demo'

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** Without Supabase credentials the app runs on example data kept in this browser. */
export const DEMO = !URL || !KEY

const real = () => createBrowserClient(URL!, KEY!)

export function createClient(): ReturnType<typeof real> {
  return DEMO ? (demoClient as unknown as ReturnType<typeof real>) : real()
}
