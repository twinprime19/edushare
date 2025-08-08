import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create a single supabase client for the entire app
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
  global: {
    headers: {
      'X-Client-Info': 'edushare@1.0.0',
    },
  },
  db: {
    schema: 'public',
  },
  realtime: {
    params: {
      eventsPerSecond: 5,
    },
  },
});

// Helper to validate session ID format
export const isValidSessionId = (sessionId: string): boolean => {
  return /^[A-Za-z0-9]{6}$/.test(sessionId);
};

// Helper to normalize session ID
export const normalizeSessionId = (sessionId: string): string => {
  return sessionId.trim().toLowerCase();
};

// Helper to sanitize and format content
export const sanitizeContent = (content: string): string => {
  const sanitized = content
    .trim()
    // More thorough HTML sanitization
    .replace(/<[^>]*>/g, '')
    // Remove potentially dangerous characters
    .replace(/[<>{}]/g, '')
    // Remove null characters
    .replace(/\0/g, '')
    // Remove control characters except newlines and tabs
    .replace(/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
    .slice(0, 10000);

  return sanitized;
};

// Helper to parse URLs and format content with improved security
export const formatContent = (text: string): string => {
  // First, escape HTML special characters
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  // Then convert newlines to <br> tags
  const withLineBreaks = escaped.replace(/\n/g, '<br>');

  // Finally, parse URLs
  const urlRegex = /(https?:\/\/[^\s<>"'{}|\\^[\]`]+)/g;
  return withLineBreaks.replace(urlRegex, (url) => {
    try {
      const parsedUrl = new URL(url);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return url;
      }
      return `<a href="${encodeURI(url)}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 underline break-all">${url}</a>`;
    } catch {
      return url;
    }
  });
};

// Rate limiting helper with improved memory management
const rateLimiter = new Map<string, number[]>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_REQUESTS = 60; // Adjusted for 3-second polling

export const checkRateLimit = (key: string): boolean => {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW;
  
  const timestamps = rateLimiter.get(key) || [];
  const validTimestamps = timestamps.filter(time => time > windowStart);
  
  if (validTimestamps.length >= MAX_REQUESTS) {
    rateLimiter.set(key, validTimestamps);
    return false;
  }
  
  validTimestamps.push(now);
  rateLimiter.set(key, validTimestamps);
  
  for (const [k, times] of rateLimiter.entries()) {
    if (k !== key) {
      const validTimes = times.filter(time => time > windowStart);
      if (validTimes.length === 0) {
        rateLimiter.delete(k);
      } else {
        rateLimiter.set(k, validTimes);
      }
    }
  }
  
  return true;
};

// Memory cleanup interval
setInterval(() => {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW;
  
  for (const [key, timestamps] of rateLimiter.entries()) {
    const validTimestamps = timestamps.filter(time => time > windowStart);
    if (validTimestamps.length === 0) {
      rateLimiter.delete(key);
    } else {
      rateLimiter.set(key, validTimestamps);
    }
  }
}, RATE_LIMIT_WINDOW);