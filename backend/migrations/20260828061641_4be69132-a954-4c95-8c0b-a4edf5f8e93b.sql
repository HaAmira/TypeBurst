ALTER TABLE public.games
  ADD CONSTRAINT games_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;