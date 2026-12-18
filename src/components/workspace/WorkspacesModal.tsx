import React, { useState, useEffect } from 'react';
import { auth } from '../../lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, User } from 'firebase/auth';
import { Transaction, FilterState } from '../../types/data';
import {
  SavedWorkspace,
  getLocalWorkspaces,
  saveLocalWorkspace,
  deleteLocalWorkspace,
  clearLocalWorkspaces,
  listCloudWorkspaces,
  saveCloudWorkspace,
  deleteCloudWorkspace,
  transferLocalToCloud,
  MAX_SAVED_ROWS,
} from '../../utils/workspaceStorage';
import { logAppAction } from '../../utils/telemetry';
import {
  X,
  Cloud,
  HardDrive,
  LogOut,
  Save,
  Trash2,
  ArrowUpRight,
  FolderOpen,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  currentTransactions: Transaction[];
  currentDatasetName: string;
  currentIsSample: boolean;
  currentFilters: FilterState;
  latestAiInsight: string | null;
  onLoadWorkspace: (workspace: SavedWorkspace) => void;
}

export const WorkspacesModal: React.FC<Props> = ({
  isOpen,
  onClose,
  user,
  currentTransactions,
  currentDatasetName,
  currentIsSample,
  currentFilters,
  latestAiInsight,
  onLoadWorkspace,
}) => {
  const [localWorkspaces, setLocalWorkspaces] = useState<SavedWorkspace[]>([]);
  const [cloudWorkspaces, setCloudWorkspaces] = useState<SavedWorkspace[]>([]);
  const [workspaceName, setWorkspaceName] = useState('');
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const refreshLocal = () => {
    setLocalWorkspaces(getLocalWorkspaces());
  };

  const refreshCloud = async (uid: string) => {
    setLoadingCloud(true);
    try {
      const list = await listCloudWorkspaces(uid);
      setCloudWorkspaces(list);
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: 'Could not load cloud workspaces right now. Please try refreshing.',
      });
    } finally {
      setLoadingCloud(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setStatusMsg(null);
    refreshLocal();
    if (currentDatasetName) {
      setWorkspaceName(currentDatasetName.replace(/\s*\(\d+\s+records\)$/i, '').trim());
    } else {
      setWorkspaceName(`Analytics Snapshot (${new Date().toLocaleDateString()})`);
    }
    if (user) {
      refreshCloud(user.uid);
    } else {
      setCloudWorkspaces([]);
    }
  }, [isOpen, user, currentDatasetName]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setStatusMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      logAppAction('User Signed In');
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: err?.message || 'Google sign-in was cancelled or failed.',
      });
    }
  };

  const handleSignOut = async () => {
    setStatusMsg(null);
    try {
      await signOut(auth);
      setCloudWorkspaces([]);
      setStatusMsg({ type: 'ok', text: 'Signed out cleanly. Local workspaces remain intact.' });
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to sign out.' });
    }
  };

  const handleSave = async (target: 'cloud' | 'local') => {
    if (currentTransactions.length === 0) return;
    const cleanName = workspaceName.trim() || 'Saved Analytics Session';
    setSaving(true);
    setStatusMsg(null);

    try {
      if (target === 'cloud' && user) {
        const { wasTruncated } = await saveCloudWorkspace(user.uid, {
          name: cleanName,
          datasetName: currentDatasetName || cleanName,
          isSampleData: currentIsSample,
          transactions: currentTransactions,
          filters: currentFilters,
          lastAiInsight: latestAiInsight || undefined,
        });
        await refreshCloud(user.uid);
        logAppAction('Save Workspace Cloud', { records: Math.min(currentTransactions.length, MAX_SAVED_ROWS) });
        setStatusMsg({
          type: 'ok',
          text: wasTruncated
            ? `Saved to your Google Cloud account (capped at ${MAX_SAVED_ROWS} rows).`
            : 'Saved to your Google Cloud account!',
        });
      } else {
        const { wasTruncated } = saveLocalWorkspace({
          name: cleanName,
          datasetName: currentDatasetName || cleanName,
          isSampleData: currentIsSample,
          transactions: currentTransactions,
          filters: currentFilters,
          lastAiInsight: latestAiInsight || undefined,
        });
        refreshLocal();
        logAppAction('Save Workspace Local', { records: Math.min(currentTransactions.length, MAX_SAVED_ROWS) });
        setStatusMsg({
          type: 'ok',
          text: wasTruncated
            ? `Saved locally in browser (capped at ${MAX_SAVED_ROWS} rows).`
            : 'Saved locally in your browser!',
        });
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: err?.message || 'Failed to save workspace.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTransferAllToCloud = async () => {
    if (!user || localWorkspaces.length === 0) return;
    setTransferring(true);
    setStatusMsg(null);
    try {
      const { transferredCount } = await transferLocalToCloud(user.uid);
      clearLocalWorkspaces();
      refreshLocal();
      await refreshCloud(user.uid);
      logAppAction('Transfer Local Data to Cloud', { count: transferredCount });
      setStatusMsg({
        type: 'ok',
        text: `Transferred ${transferredCount} local workspace${transferredCount === 1 ? '' : 's'} to your Google Cloud account!`,
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'Could not transfer local workspaces to the cloud. Please try again.',
      });
    } finally {
      setTransferring(false);
    }
  };

  const handleTransferSingle = async (ws: SavedWorkspace) => {
    if (!user) return;
    setTransferring(true);
    setStatusMsg(null);
    try {
      await transferLocalToCloud(user.uid, [ws.id]);
      deleteLocalWorkspace(ws.id);
      refreshLocal();
      await refreshCloud(user.uid);
      logAppAction('Transfer Local Data to Cloud', { count: 1 });
      setStatusMsg({
        type: 'ok',
        text: `Transferred "${ws.name}" to your Google Cloud account!`,
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: `Could not transfer "${ws.name}" to the cloud.`,
      });
    } finally {
      setTransferring(false);
    }
  };

  const handleDelete = async (ws: SavedWorkspace) => {
    setStatusMsg(null);
    try {
      if (ws.source === 'cloud' && user) {
        await deleteCloudWorkspace(user.uid, ws.id);
        await refreshCloud(user.uid);
      } else {
        deleteLocalWorkspace(ws.id);
        refreshLocal();
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to delete workspace.' });
    }
  };

  const handleLoad = (ws: SavedWorkspace) => {
    onLoadWorkspace(ws);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Saved Workspaces & Account Sync
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Save locally anytime, or sign in with Google to sync &amp; transfer to the cloud
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* 1. Google Account Status Bar */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {user ? (
              <>
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                      {(user.displayName || user.email || 'U').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {user.displayName || 'Signed-In User'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {user.email} · Cloud Sync Active
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Guest Mode (Local Browser Storage)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Sign in with Google to save datasets privately in the cloud and transfer local snapshots across devices.
                  </p>
                </div>
                <button
                  onClick={handleGoogleSignIn}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs flex items-center gap-2 shrink-0 self-start sm:self-auto transition-colors"
                >
                  <svg className="w-3.5 h-3.5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.15 21.32 7.21 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.39-1.49-.39-2.24s.14-1.52.39-2.24V6.6H1.18C.43 8.12 0 9.83 0 12s.43 3.88 1.18 5.4l4.09-3.16z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.21 0 3.15 2.68 1.18 6.6l4.09 3.16c.95-2.85 3.6-4.96 6.73-4.96z"/>
                  </svg>
                  <span>Sign in with Google</span>
                </button>
              </>
            )}
          </div>

          {/* Status Message */}
          {statusMsg && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              }`}
            >
              {statusMsg.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* 2. Local-to-Cloud Transfer Prompt (when signed in and local items exist) */}
          {user && localWorkspaces.length > 0 && (
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>
                    Transfer Local Data ({localWorkspaces.length} saved snapshot{localWorkspaces.length === 1 ? '' : 's'})
                  </span>
                </div>
                <p className="text-[11px] text-blue-700 dark:text-blue-300">
                  Move your browser-saved snapshots into your private Google Cloud account so you can access them anywhere.
                </p>
              </div>
              <button
                onClick={handleTransferAllToCloud}
                disabled={transferring}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold shrink-0 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${transferring ? 'animate-spin' : ''}`} />
                <span>{transferring ? 'Transferring...' : 'Transfer All to Cloud'}</span>
              </button>
            </div>
          )}

          {/* 3. Save Current Dataset Section */}
          {currentTransactions.length > 0 && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5 text-blue-500" />
                  <span>Save Active Dataset &amp; Slicers</span>
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {currentTransactions.length} records{latestAiInsight ? ' + AI summary' : ''}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  maxLength={120}
                  placeholder="Name this workspace (e.g., Q3 Retail Orders)..."
                  className="flex-1 text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <div className="flex items-center gap-2 shrink-0">
                  {user && (
                    <button
                      onClick={() => handleSave('cloud')}
                      disabled={saving}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Cloud className="w-3.5 h-3.5" />
                      <span>Save to Cloud</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleSave('local')}
                    disabled={saving}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      user
                        ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Save Locally</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. Cloud Saved Workspaces (when signed in) */}
          {user && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-blue-500" />
                  <span>Your Cloud Workspaces ({cloudWorkspaces.length})</span>
                </h4>
                <button
                  onClick={() => refreshCloud(user.uid)}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingCloud ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {loadingCloud ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading cloud workspaces...</div>
              ) : cloudWorkspaces.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  No workspaces saved in the cloud yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {cloudWorkspaces.map((ws) => (
                    <div
                      key={ws.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-2">
                          <span>{ws.name}</span>
                          {ws.lastAiInsight && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-medium">
                              <Sparkles className="w-2.5 h-2.5" />
                              AI Summary
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                          {ws.recordCount} records · Updated {new Date(ws.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleLoad(ws)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Load</span>
                        </button>
                        <button
                          onClick={() => handleDelete(ws)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-200 transition-colors"
                          title="Delete cloud workspace"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. Local Browser Workspaces */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-slate-500" />
              <span>Local Browser Workspaces ({localWorkspaces.length})</span>
            </h4>

            {localWorkspaces.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                No workspaces saved in this browser yet.
              </div>
            ) : (
              <div className="space-y-2">
                {localWorkspaces.map((ws) => (
                  <div
                    key={ws.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-2">
                        <span>{ws.name}</span>
                        {ws.lastAiInsight && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-medium">
                            <Sparkles className="w-2.5 h-2.5" />
                            AI Summary
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        {ws.recordCount} records · Saved {new Date(ws.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {user && (
                        <button
                          onClick={() => handleTransferSingle(ws)}
                          disabled={transferring}
                          className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-medium flex items-center gap-1"
                          title="Transfer this local workspace to your Google Cloud account"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>Move to Cloud</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleLoad(ws)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Load</span>
                      </button>
                      <button
                        onClick={() => handleDelete(ws)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-200 transition-colors"
                        title="Delete local workspace"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-400">
          <span>{user ? 'Cloud storage isolated per verified account' : 'Stored privately in your browser'}</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
