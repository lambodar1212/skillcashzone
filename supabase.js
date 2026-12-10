
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://uvqajqgmtvavbvvjghyj.supabase.co";

const SUPABASE_KEY = "sb_publishable_H30FGneUeqhcA9Jq4QK8Dg_QS57G1EY";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
