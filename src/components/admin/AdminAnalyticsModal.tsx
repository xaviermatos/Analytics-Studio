import React, { useState, useEffect } from 'react';
import { auth, db, OperationType, handleFirestoreError } from '../../lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { Shield, Lock, LogOut, Users, Activity, BarChart2, RefreshCw, X, AlertTriangle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

interface AnalyticsEventDoc {
  id: string;
  eventType: string;
  sessionId: string;
  actionName?: string;
  metadata?: string;
  timestamp: string;
}

export const AdminAnalyticsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [accessStatus, setAccessStatus] = useState<'idle' | 'checking' | 'granted' | 'denied'>('idle');
  const [events, setEvents] = useState<AnalyticsEventDoc[]>([]);
  const [fetchingData, setFetchingData] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchAnalyticsData = async () => {
    setFetchingData(true);
    setAuthError(null);
    try {
      const q = query(collection(db, 'analytics_events'), orderBy('timestamp', 'desc'), limit(100));
      const querySnapshot = await getDocs(q);
      const docs: AnalyticsEventDoc[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        docs.push({
          id: docSnap.id,
          eventType: data.eventType,
          sessionId: data.sessionId,
          actionName: data.actionName,
          metadata: data.metadata,
          timestamp: data.timestamp || new Date().toISOString(),
        });
      });
      setEvents(docs);
      setAccessStatus('granted');
    } catch (error: any) {
      const code = String(error?.code || '').toLowerCase();
      const message = String(error?.message || '').toLowerCase();
      if (
        code.includes('permission-denied') ||
        message.includes('permission-denied') ||
        message.includes('missing or insufficient permissions')
      ) {
        setEvents([]);
        setAccessStatus('denied');
      } else {
        setAuthError('Unable to load analytics right now. Please try refreshing.');
        try {
          handleFirestoreError(error, OperationType.LIST, 'analytics_events');
        } catch {
          // Structured error logged via handleFirestoreError
        }
      }
    } finally {
      setFetchingData(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (!currentUser) {
        setEvents([]);
        setAccessStatus('idle');
        return;
      }
      if (!isOpen) return;
      if (!currentUser.emailVerified) {
        setEvents([]);
        setAccessStatus('denied');
        return;
      }
      setAccessStatus('checking');
      fetchAnalyticsData();
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      setAuthError(error.message || 'Failed to sign in with Google.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setEvents([]);
      setAccessStatus('idle');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (!isOpen) return null;

  const isOwner = Boolean(user && accessStatus === 'granted');

  // Computed metrics
  const actionRuns = events.filter(e => e.eventType === 'action_run');
  const uniqueVisitorsCount = new Set(events.map(e => e.sessionId)).size;
  
  const actionBreakdown: Record<string, number> = {};
  actionRuns.forEach(e => {
    const name = e.actionName || 'Unknown Action';
    actionBreakdown[name] = (actionBreakdown[name] || 0) + 1;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Admin Analytics Dashboard</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold">
                  Secured
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time telemetry and usage intelligence
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading || (user && accessStatus === 'checking') ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              Verifying administrative permissions...
            </div>
          ) : !user ? (
            /* Unauthenticated state */
            <div className="py-12 px-4 text-center max-w-md mx-auto space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto ring-8 ring-blue-50/50 dark:ring-blue-950/20">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Owner Authentication Required
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  This administrative analytics dashboard is strictly restricted to the application owner. Please sign in with Google to verify your credentials.
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                onClick={handleGoogleLogin}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2.5"
              >
                <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.15 21.32 7.21 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.39-1.49-.39-2.24s.14-1.52.39-2.24V6.6H1.18C.43 8.12 0 9.83 0 12s.43 3.88 1.18 5.4l4.09-3.16z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.21 0 3.15 2.68 1.18 6.6l4.09 3.16c.95-2.85 3.6-4.96 6.73-4.96z"/>
                </svg>
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : !isOwner ? (
            /* Unauthorized / Access Denied state (without exposing owner email) */
            <div className="py-12 px-4 text-center max-w-md mx-auto space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto ring-8 ring-red-50/50 dark:ring-red-950/20">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Access Denied
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your Google account is signed in, but you do not have administrative permissions to view analytics for this application.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleLogout}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs transition-colors flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition-colors"
                >
                  Return to App
                </button>
              </div>
            </div>
          ) : (
            /* Owner Admin Dashboard */
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
                    XO
                  </div>
                  <div>
                    <div className="text-sm font-bold text-blue-900 dark:text-blue-200">
                      Welcome back, Owner
                    </div>
                    <div className="text-xs text-blue-700 dark:text-blue-300 font-mono">
                      {user.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={fetchAnalyticsData}
                    disabled={fetchingData}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 transition-colors flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${fetchingData ? 'animate-spin' : ''}`} />
                    <span>Refresh Data</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
                    <span>Unique Visitors</span>
                    <Users className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                    {uniqueVisitorsCount}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Tracked visitor sessions</div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
                    <span>Total Actions Run</span>
                    <Activity className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                    {actionRuns.length}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Core features executed</div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
                    <span>Total Event Logs</span>
                    <BarChart2 className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                    {events.length}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Recent telemetry records</div>
                </div>
              </div>

              {/* Usage Distribution Breakdown */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Usage Distribution Breakdown
                </h3>
                {Object.keys(actionBreakdown).length === 0 ? (
                  <p className="text-xs text-slate-500">No action events recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(actionBreakdown).map(([actionName, count]) => {
                      const percentage = Math.round((count / Math.max(actionRuns.length, 1)) * 100);
                      return (
                        <div key={actionName} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700 dark:text-slate-300 font-mono">{actionName}</span>
                            <span className="text-slate-500 font-mono">{count} runs ({percentage}%)</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent Activity Log */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Recent Activity Logs
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">Last 100 events</span>
                </div>

                {events.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    No analytics events found in Firestore.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-mono text-[11px]">
                          <th className="pb-2.5 font-medium">Event Type</th>
                          <th className="pb-2.5 font-medium">Action Name</th>
                          <th className="pb-2.5 font-medium">Session ID</th>
                          <th className="pb-2.5 font-medium">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-mono">
                        {events.map((ev) => (
                          <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2.5">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                                ev.eventType === 'visitor_session'
                                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              }`}>
                                {ev.eventType}
                              </span>
                            </td>
                            <td className="py-2.5 text-slate-700 dark:text-slate-300">
                              {ev.actionName || '—'}
                            </td>
                            <td className="py-2.5 text-slate-400 text-[11px] truncate max-w-[120px]">
                              {ev.sessionId}
                            </td>
                            <td className="py-2.5 text-slate-500 text-[11px]">
                              {new Date(ev.timestamp).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
