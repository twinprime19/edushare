# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

**EduShare** is a real-time content sharing platform for educational presentations. It allows speakers to share content that students can view instantly without authentication, using a simple 6-character session ID.

## Technology Stack

- **Frontend**: React 18 with TypeScript
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Icons**: Lucide React

## Development Commands

```bash
# Install dependencies
npm install

# Development server (user will run this manually)
npm run dev

# Build for production
npm run build

# Lint the codebase
npm run lint

# Preview production build
npm run preview
```

## Architecture Overview

### Frontend Structure
- **App.tsx**: Main router configuration with three routes:
  - `/` - Student view for accessing shared content
  - `/speaker/login` - Speaker authentication
  - `/speaker/dashboard` - Speaker content management

### Key Components
- **SpeakerDashboard**: Manages content creation and session display
- **SpeakerLogin**: Handles speaker authentication via Supabase
- **StudentView**: Displays shared content using session ID (no auth required)

### Data Flow
1. Speakers authenticate through Supabase Auth
2. Speakers create sessions with unique 6-character IDs
3. Content is stored in Supabase `sessions` table
4. Students access content via session ID without authentication
5. Real-time updates delivered through Supabase subscriptions

### Supabase Integration
- **Client**: Configured in `src/lib/supabase.ts`
- **Environment Variables Required**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- **Features Used**:
  - Authentication (PKCE flow)
  - Row Level Security (RLS)
  - Realtime subscriptions
  - Rate limiting (60 requests/minute)

### Database Schema

**sessions** table:
- `id` (uuid): Primary key
- `session_id` (text): Unique 6-character identifier
- `content` (text): Shared content
- `created_at` (timestamptz): Creation timestamp

**Security Policies**:
- Authenticated users can create/read sessions
- Public users can only read sessions

### Security Features
- Content sanitization to prevent XSS
- URL validation and safe link rendering
- Rate limiting on API requests
- Session ID validation (6 alphanumeric characters)
- HTML entity escaping

## Development Guidelines

### Port Configuration
- Always use random, non-default ports for services
- Configure Vite dev server port in `vite.config.ts` if needed
- Document chosen ports in configuration

### Code Conventions
- Use TypeScript for all new components
- Follow existing React patterns with functional components and hooks
- Maintain Tailwind CSS utility classes for styling
- Keep components in `src/components/`
- Utility functions in `src/lib/`

### Testing & Quality
- Run `npm run lint` before committing
- TypeScript strict mode is enabled
- ESLint configured with React and TypeScript rules

## Important Notes

- Never start dev servers automatically - user will run manually
- Session IDs are case-insensitive and normalized to lowercase
- Content is limited to 10,000 characters
- Rate limiting: 60 requests per minute per key
- Memory cleanup runs every 60 seconds for rate limiter