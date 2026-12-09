-- Bahjawi Live — Supabase migrations (trial42)
-- Run manually in Supabase Dashboard > SQL Editor. Never run service_role in client.
-- Tables are additive; existing trial38/trial41 tables kept.

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  username text,
  avatar_url text,
  bio text,
  coins integer NOT NULL DEFAULT 100,
  points integer NOT NULL DEFAULT 0,
  is_admin boolean NOT NULL DEFAULT false,
  is_banned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rooms (
  id text PRIMARY KEY,
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  category text DEFAULT 'دردشة',
  desc text DEFAULT '',
  host_id uuid REFERENCES public.profiles(id),
  host_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.follows (
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE TABLE IF NOT EXISTS public.dms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  text text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  room_id text,
  gift_id text NOT NULL,
  coin_cost integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Keep existing chat table if present (trial40 style)
CREATE TABLE IF NOT EXISTS public.room_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id text NOT NULL,
  author text NOT NULL,
  text text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_rooms_host ON public.rooms(host_id);
CREATE INDEX IF NOT EXISTS idx_dms_from ON public.dms(from_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dms_to ON public.dms(to_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gifts_sender ON public.gifts(sender_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_room_messages_room ON public.room_messages(room_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_messages ENABLE ROW LEVEL SECURITY;

-- Policies: permissive for anon+authenticated for trial (tighten via admin flag in production)
DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "rooms_select_all" ON public.rooms;
CREATE POLICY "rooms_select_all" ON public.rooms FOR SELECT USING (true);
DROP POLICY IF EXISTS "rooms_insert_auth" ON public.rooms;
CREATE POLICY "rooms_insert_auth" ON public.rooms FOR INSERT WITH CHECK (auth.role() IN ('anon','authenticated'));
DROP POLICY IF EXISTS "rooms_delete_host_admin" ON public.rooms;
CREATE POLICY "rooms_delete_host_admin" ON public.rooms FOR DELETE USING (auth.uid() = host_id);

DROP POLICY IF EXISTS "follows_all" ON public.follows;
CREATE POLICY "follows_all" ON public.follows FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "dms_all" ON public.dms;
CREATE POLICY "dms_all" ON public.dms FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "gifts_all" ON public.gifts;
CREATE POLICY "gifts_all" ON public.gifts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "room_messages_all" ON public.room_messages;
CREATE POLICY "room_messages_all" ON public.room_messages FOR ALL USING (true) WITH CHECK (true);

-- Coins RPC (winner-only in client; server authority)
CREATE OR REPLACE FUNCTION public.adjust_coins(delta integer)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE v integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  UPDATE public.profiles SET coins = COALESCE(coins,0) + delta WHERE id = auth.uid() RETURNING coins INTO v;
  IF v IS NULL THEN
    INSERT INTO public.profiles(id, display_name, username, coins) VALUES (auth.uid(), 'لاعب', 'لاعب', 100+delta) ON CONFLICT (id) DO UPDATE SET coins = EXCLUDED.coins RETURNING coins INTO v;
  END IF;
  RETURN v;
END;
$$;

-- Legacy name used in trial41
CREATE OR REPLACE FUNCTION public.adjust_my_coins(delta integer)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  RETURN public.adjust_coins(delta);
END;
$$;

-- Admin flag helper (set manually: UPDATE profiles SET is_admin=true WHERE email = 'you@example.com' via auth.users)
-- Do NOT expose admin bypass in client; RLS for admin actions is manual in dashboard for trial.
