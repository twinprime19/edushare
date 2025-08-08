/*
  # Add messages support
  
  1. New Tables
    - `messages`
      - `id` (uuid, primary key)
      - `session_id` (uuid, foreign key to sessions.id)
      - `content` (text)
      - `created_at` (timestamp)
  
  2. Changes
    - Add foreign key constraint to ensure referential integrity
    
  3. Security
    - Enable RLS on `messages` table
    - Add policies for authenticated users to manage messages
    - Add policy for public users to view messages
*/

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Speakers can manage messages"
  ON messages
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view messages"
  ON messages
  FOR SELECT
  TO public
  USING (true);