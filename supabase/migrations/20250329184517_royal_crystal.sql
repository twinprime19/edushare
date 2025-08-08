/*
  # Create speaker account

  1. Changes
    - Create a speaker account using Supabase's auth functions
    - Email: speaker@example.com
    - Password: speaker123 (should be changed after first login)

  2. Security
    - Uses Supabase's built-in auth system
    - Password is securely hashed
    - Uses proper auth functions instead of direct table insertion
*/

-- Create the speaker account using auth functions
SELECT auth.create_user(
  uid := gen_random_uuid(),
  email := 'speaker@example.com',
  password := 'speaker123',
  email_confirmed := true,
  created_at := now(),
  updated_at := now()
);