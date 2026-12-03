// Supabase project — same backend as the iOS app. The anon/publishable key is
// RLS-gated and designed to ship in a client. (Vite env vars override if set.)
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://xyahxwtxwspqpeuvoeak.supabase.co'

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5YWh4d3R4d3NwcXBldXZvZWFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4NjY1MDcsImV4cCI6MjA5NzQ0MjUwN30.jXnf5BmlhuJX5ZnjN5_Fjq7V40-ldEz9tF5hSSmbeVI'

// Magic Maker (the paid AI card generator) is retired: the app is fully free.
// Its web upsells stay in the code but hidden behind this flag.
export const MAGIC_MAKER_ENABLED = false
