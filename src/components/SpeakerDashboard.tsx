import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, sanitizeContent, checkRateLimit, formatContent } from '../lib/supabase';
import { nanoid } from 'nanoid';
import { Plus, LogOut, Send } from 'lucide-react';

export default function SpeakerDashboard() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [content, setContent] = useState('');
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [lastFetch, setLastFetch] = useState(0);
  const [contentError, setContentError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
    loadSessions();
  }, []);

  useEffect(() => {
    let interval: number;
    if (selectedSession) {
      loadMessages();
      interval = window.setInterval(() => {
        const now = Date.now();
        if (now - lastFetch >= 3000) {
          loadMessages();
          setLastFetch(now);
        }
      }, 3000);
    }
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [selectedSession, lastFetch]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/speaker/login');
      return;
    }
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await supabase.auth.signOut();
      navigate('/speaker/login');
    }
  };

  const validateContent = (text: string): boolean => {
    if (!text.trim()) {
      setContentError('Nội dung không được để trống');
      return false;
    }
    if (text.length > 10000) {
      setContentError('Nội dung không được vượt quá 10000 ký tự');
      return false;
    }
    setContentError('');
    return true;
  };

  const loadSessions = async () => {
    if (!checkRateLimit('load_sessions')) {
      console.warn('Rate limit exceeded for session loading');
      return;
    }

    const { data, error } = await supabase
      .from('sessions')
      .select('id, session_id, content, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading sessions:', error);
      return;
    }

    setSessions(data || []);
  };

  const loadMessages = async () => {
    if (!selectedSession || !checkRateLimit(`messages_${selectedSession.id}`)) {
      return;
    }

    const { data, error } = await supabase
      .from('messages')
      .select('id, content, created_at')
      .eq('session_id', selectedSession.id)
      .order('created_at', { ascending: true })
      .limit(10);

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }

    setMessages(data || []);
  };

  const createSession = async () => {
    if (!checkRateLimit('create_session')) {
      return;
    }

    if (!validateContent(content)) {
      return;
    }

    const sanitizedContent = sanitizeContent(content);
    if (!sanitizedContent) {
      return;
    }

    const sessionId = nanoid(6).toLowerCase();
    const { data, error } = await supabase
      .from('sessions')
      .insert([
        {
          session_id: sessionId,
          content: sanitizedContent,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error creating session:', error);
      return;
    }

    setContent('');
    loadSessions();
    setSelectedSession(data);
  };

  const sendMessage = async () => {
    if (!selectedSession || !newMessage.trim() || !checkRateLimit('send_message')) {
      return;
    }

    if (!validateContent(newMessage)) {
      return;
    }

    const sanitizedMessage = sanitizeContent(newMessage);
    if (!sanitizedMessage) {
      return;
    }

    const { error } = await supabase
      .from('messages')
      .insert([
        {
          session_id: selectedSession.id,
          content: sanitizedMessage,
        },
      ]);

    if (error) {
      console.error('Error sending message:', error);
      return;
    }

    setNewMessage('');
    loadMessages();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/speaker/login');
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    }).format(date);
  };

  const renderContent = (text: string) => {
    return <div dangerouslySetInnerHTML={{ __html: formatContent(text) }} />;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Speaker Dashboard</h1>
        <button
          onClick={handleLogout}
          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </button>
      </div>

      {!selectedSession ? (
        <div className="bg-white shadow-md rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Create New Session</h2>
          <div className="space-y-4">
            <textarea
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                validateContent(e.target.value);
              }}
              className="w-full h-48 p-4 border rounded-md font-mono text-sm resize-y"
              placeholder="Enter initial session content..."
              maxLength={10000}
              spellCheck="false"
            />
            {contentError && (
              <p className="text-red-600 text-sm">{contentError}</p>
            )}
            <div className="text-right text-sm text-gray-500">
              {content.length}/10000 characters
            </div>
            <button
              onClick={createSession}
              disabled={!content.trim() || !!contentError}
              className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Session
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white shadow-md rounded-lg p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Session: {selectedSession.session_id}</h2>
            <button
              onClick={() => setSelectedSession(null)}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Back to Sessions
            </button>
          </div>
          <div className="border rounded-md p-4 mb-4 h-96 overflow-y-auto">
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-md">
                <p className="text-sm text-gray-500 mb-2">Initial Content:</p>
                <div className="text-gray-700 whitespace-pre-wrap break-all">
                  {renderContent(selectedSession.content)}
                </div>
              </div>
              {messages.map((message) => (
                <div key={message.id} className="bg-indigo-50 p-4 rounded-md">
                  <div className="text-gray-700 whitespace-pre-wrap break-all">
                    {renderContent(message.content)}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {formatTimestamp(message.created_at)}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <textarea
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                validateContent(e.target.value);
              }}
              placeholder="Type a new message..."
              className="w-full h-32 p-4 border rounded-md font-mono text-sm resize-y"
              onKeyPress={(e) => e.ctrlKey && e.key === 'Enter' && sendMessage()}
              maxLength={10000}
              spellCheck="false"
            />
            {contentError && (
              <p className="text-red-600 text-sm">{contentError}</p>
            )}
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">
                Press Ctrl+Enter to send • {newMessage.length}/10000 characters
              </span>
              <button
                onClick={sendMessage}
                disabled={!newMessage.trim() || !!contentError}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 flex items-center"
              >
                <Send className="h-4 w-4 mr-2" />
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">Recent Sessions</h2>
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="border rounded-md p-4 cursor-pointer hover:bg-gray-50"
              onClick={() => setSelectedSession(session)}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium">Session ID: {session.session_id}</span>
                <span className="text-sm text-gray-500">
                  {formatTimestamp(session.created_at)}
                </span>
              </div>
              <div className="text-gray-700 line-clamp-2 break-all">
                {renderContent(session.content)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}