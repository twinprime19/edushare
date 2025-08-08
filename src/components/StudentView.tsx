import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase, isValidSessionId, sanitizeContent, checkRateLimit, normalizeSessionId, formatContent } from '../lib/supabase';
import { Search, Copy, Check, KeyRound } from 'lucide-react';

export default function StudentView() {
  const [sessionId, setSessionId] = useState('');
  const [session, setSession] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastFetch, setLastFetch] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let interval: number;
    if (session) {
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
  }, [session, lastFetch]);

  const loadMessages = async () => {
    if (!session) return;
    
    if (!checkRateLimit(`messages_${session.id}`)) {
      console.warn('Rate limit exceeded for message loading');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('messages')
        .select('id, content, created_at')
        .eq('session_id', session.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      if (data) {
        setMessages(data);
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    }
  };

  const findSession = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!checkRateLimit('find_session')) {
      setError('Vui lòng đợi một chút trước khi thử lại.');
      return;
    }

    const normalizedId = normalizeSessionId(sessionId);
    
    if (!isValidSessionId(sessionId)) {
      setError('ID phiên không hợp lệ. Vui lòng chỉ sử dụng chữ và số, độ dài 6 ký tự.');
      return;
    }

    setLoading(true);
    setError('');
    setSession(null);
    setMessages([]);

    try {
      const { data, error } = await supabase
        .from('sessions')
        .select('id, session_id, content, created_at')
        .ilike('session_id', normalizedId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setError('Không tìm thấy phiên. Vui lòng kiểm tra ID phiên và thử lại.');
        return;
      }

      setSession(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        if (copiedId === id) {
          setCopiedId(null);
        }
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const renderContent = (text: string) => {
    return <div dangerouslySetInnerHTML={{ __html: formatContent(text) }} />;
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Chào mừng hội viên YBA Thủ Đức và Khách Mời</h1>
        <p className="text-gray-600">Nhập ID phiên để xem nội dung.</p>
      </div>

      <div className="bg-white shadow-md rounded-lg p-6">
        <form onSubmit={findSession} className="mb-6" autoComplete="off">
          <div className="flex gap-2">
            <input
              type="text"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="Nhập ID phiên"
              className="flex-1 p-2 border rounded-md"
              maxLength={6}
              pattern="[A-Za-z0-9]{6}"
              autoComplete="off"
              spellCheck="false"
            />
            <button
              type="submit"
              disabled={loading || !sessionId.trim()}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 flex items-center"
            >
              <Search className="h-4 w-4 mr-2" />
              {loading ? 'Đang tìm...' : 'Tìm phiên'}
            </button>
          </div>
        </form>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-md mb-4" role="alert">
            {error}
          </div>
        )}

        {session && (
          <div className="space-y-6">
            <div className="bg-gray-50 p-6 rounded-lg">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Nội dung ban đầu</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyToClipboard(session.content, 'session')}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
                    title="Sao chép nội dung"
                  >
                    {copiedId === 'session' ? (
                      <>
                        <Check className="h-4 w-4 text-green-500" />
                        <span className="text-green-500">Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Sao chép</span>
                      </>
                    )}
                  </button>
                  <span className="text-sm font-medium px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full">
                    ID phiên: {session.session_id}
                  </span>
                </div>
              </div>
              <div className="prose prose-sm max-w-none">
                {renderContent(session.content)}
              </div>
              <div className="mt-4 text-xs text-gray-500">
                Đăng lúc {formatTimestamp(session.created_at)}
              </div>
            </div>
            
            {messages.length > 0 && (
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold mb-4 text-gray-900">Cập nhật</h3>
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div 
                      key={message.id} 
                      className="bg-white border border-gray-200 p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="text-xs text-gray-500">
                          Đăng lúc {formatTimestamp(message.created_at)}
                        </div>
                        <button
                          onClick={() => copyToClipboard(message.content, message.id)}
                          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-md hover:bg-gray-50 transition-colors ml-4"
                          title="Sao chép nội dung"
                        >
                          {copiedId === message.id ? (
                            <>
                              <Check className="h-4 w-4 text-green-500" />
                              <span className="text-green-500">Đã sao chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4 text-gray-500" />
                              <span className="text-gray-600">Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="prose prose-sm max-w-none">
                        {renderContent(message.content)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Speaker link with improved visibility */}
      <div className="fixed bottom-4 right-4">
        <Link 
          to="/speaker"
          className="flex items-center gap-2 px-3 py-2 bg-white/80 hover:bg-white/95 backdrop-blur-sm rounded-full shadow-sm hover:shadow-md transition-all duration-200 group"
          aria-label="Speaker access"
        >
          <KeyRound className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
          <span className="text-sm text-gray-400 group-hover:text-gray-600">Speaker Access</span>
        </Link>
      </div>
    </div>
  );
}