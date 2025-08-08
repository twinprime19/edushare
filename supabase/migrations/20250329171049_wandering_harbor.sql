/*
  # Create sessions table for speaker content

  1. New Tables
    - `sessions`
      - `id` (uuid, primary key)
      - `session_id` (text, unique) - Short ID for students to access content
      - `content` (text) - The content shared by the speaker
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `sessions` table
    - Add policies for:
      - Authenticated users (speakers) can insert and select
      - Public users (students) can only select
*/

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text UNIQUE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users (speakers) to insert and select
CREATE POLICY "Speakers can manage sessions"
  ON sessions
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow public users (students) to select only
CREATE POLICY "Students can view sessions"
  ON sessions
  FOR SELECT
  TO public
  USING (true);