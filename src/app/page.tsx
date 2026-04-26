'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { createTable, joinTable, findTableByRoomCode, Player } from '@/lib/firebase';
import AuthModal from '@/components/Auth';
import AdSense from '@/components/AdSense';

export default function Home() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'bots' | 'create' | 'join' | null>(null);
  const [loading, setLoading] = useState(false);
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [createdRoomCode, setCreatedRoomCode] = useState('');
  const [createdTableId, setCreatedTableId] = useState('');
  const [copied, setCopied] = useState(false);
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const requireAuth = (action: 'bots' | 'create' | 'join') => {
    if (!user) {
      setPendingAction(action);
      setAuthModalOpen(true);
      return false;
    }
    return true;
  };

  // Play vs Computer
  const handlePlayVsComputer = async () => {
    if (!requireAuth('bots')) return;
    if (!user) return;

    setLoading(true);
    try {
      const { tableId } = await createTable(true);
      const player: Player = {
        uid: user.uid,
        name: user.displayName || 'Player',
        chips: 1000,
        hand: [],
        folded: false,
        isBot: false,
        ready: false
      };
      await joinTable(tableId, player);
      router.push(`/table/${tableId}`);
    } catch (error) {
      console.error('Error creating table:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create Room
  const handleCreateRoom = async () => {
    if (!requireAuth('create')) return;
    if (!user) return;

    setLoading(true);
    try {
      const { tableId, roomCode } = await createTable(false);
      const player: Player = {
        uid: user.uid,
        name: user.displayName || 'Player',
        chips: 1000,
        hand: [],
        folded: false,
        isBot: false,
        ready: false
      };
      await joinTable(tableId, player);
      setCreatedRoomCode(roomCode);
      setCreatedTableId(tableId);
    } catch (error) {
      console.error('Error creating room:', error);
    } finally {
      setLoading(false);
    }
  };

  // Join Room
  const handleJoinRoom = async () => {
    if (!requireAuth('join')) return;
    if (!user) return;

    if (!joinCode.trim()) {
      setJoinError('Please enter a room code');
      return;
    }

    setLoading(true);
    setJoinError('');
    try {
      const result = await findTableByRoomCode(joinCode.trim().toUpperCase());
      if (!result) {
        setJoinError('Room not found. Check the code and try again.');
        setLoading(false);
        return;
      }
      const player: Player = {
        uid: user.uid,
        name: user.displayName || 'Player',
        chips: 1000,
        hand: [],
        folded: false,
        isBot: false,
        ready: false
      };
      await joinTable(result.tableId, player);
      router.push(`/table/${result.tableId}`);
    } catch (error: unknown) {
      setJoinError(error instanceof Error ? error.message : 'Failed to join room');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = () => {
    setAuthModalOpen(false);
    if (pendingAction === 'bots') {
      setTimeout(() => handlePlayVsComputer(), 100);
    } else if (pendingAction === 'create') {
      setTimeout(() => handleCreateRoom(), 100);
    } else if (pendingAction === 'join') {
      setShowJoinInput(true);
    }
    setPendingAction(null);
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(createdRoomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyInviteLink = () => {
    const link = `${window.location.origin}/join/${createdRoomCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-radial from-amber-500/10 to-transparent rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-radial from-green-500/10 to-transparent rounded-full blur-3xl" />
      </div>

      {/* Header with auth status */}
      <div className="fixed top-4 right-4 z-40">
        {user ? (
          <div className="flex items-center gap-4">
            <span className="text-slate-300 text-sm">
              Welcome, <span className="text-amber-400 font-medium">{user.displayName}</span>
            </span>
            <button
              onClick={logout}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-lg text-sm transition-colors"
          >
            Sign In
          </button>
        )}
      </div>

      {/* 3-column layout: Ad | Content | Ad */}
      <div className="relative z-10 flex w-full max-w-7xl items-start justify-center gap-6">

        {/* Left Ad Panel */}
        <div className="hidden lg:block w-[200px] flex-shrink-0 sticky top-24">
          <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-2 min-h-[600px] flex items-center justify-center">
            <AdSense adSlot="1234567890" className="w-full" />
          </div>
        </div>

        {/* Center Content */}
        <div className="flex-1 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            {/* Logo */}
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            >
              <h1 className="text-7xl sm:text-9xl font-black mb-4">
                <span className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-2xl">
                  POKER
                </span>
              </h1>
              <p className="text-slate-400 text-lg mb-8 tracking-wide">Texas Hold&apos;em • Free to Play</p>
            </motion.div>

            {/* Playing cards decoration */}
            <div className="flex justify-center gap-3 mb-12">
              {['♠', '♥', '♦', '♣'].map((suit, i) => (
                <motion.div
                  key={suit}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className={`text-4xl sm:text-5xl ${suit === '♥' || suit === '♦' ? 'text-red-500' : 'text-white'
                    }`}
                >
                  {suit}
                </motion.div>
              ))}
            </div>

            {/* Room Created Success — shown after creating a room */}
            <AnimatePresence>
              {createdRoomCode && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="mb-8 bg-gradient-to-br from-green-900/50 to-emerald-900/50 border border-green-500/30 rounded-2xl p-6"
                >
                  <h3 className="text-green-400 font-bold text-lg mb-3">🎉 Room Created!</h3>
                  <p className="text-slate-300 text-sm mb-4">Share this code with friends:</p>

                  {/* Room Code Display */}
                  <div className="bg-slate-900/80 rounded-xl p-4 mb-4">
                    <div className="text-4xl sm:text-5xl font-mono font-black text-amber-400 tracking-[0.3em] select-all">
                      {createdRoomCode}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={copyRoomCode}
                      className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      {copied ? '✓ Copied!' : '📋 Copy Code'}
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={copyInviteLink}
                      className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      🔗 Copy Invite Link
                    </motion.button>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => router.push(`/table/${createdTableId}`)}
                    className="mt-4 w-full py-4 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold text-lg rounded-xl transition-all shadow-lg shadow-green-500/20"
                  >
                    Enter Waiting Room →
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Game mode buttons */}
            {!createdRoomCode && (
              <div className="flex flex-col gap-4 mb-8">
                {/* Play vs Computer */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handlePlayVsComputer}
                  disabled={loading || authLoading}
                  className="group relative w-full px-10 py-5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xl rounded-2xl shadow-xl shadow-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                >
                  <span className="relative z-10 flex items-center justify-center gap-3">
                    <span className="text-2xl">🤖</span>
                    Play vs Computer
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-indigo-400 opacity-0 group-hover:opacity-20 transition-opacity" />
                </motion.button>

                {/* Create Room */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCreateRoom}
                  disabled={loading || authLoading}
                  className="group relative w-full px-10 py-5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold text-xl rounded-2xl shadow-xl shadow-amber-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                >
                  <span className="relative z-10 flex items-center justify-center gap-3">
                    <span className="text-2xl">🏠</span>
                    Create Room
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-300 to-yellow-300 opacity-0 group-hover:opacity-30 transition-opacity" />
                </motion.button>

                {/* Join Room */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    if (!requireAuth('join')) return;
                    setShowJoinInput(!showJoinInput);
                  }}
                  disabled={loading || authLoading}
                  className="group relative w-full px-10 py-5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold text-xl rounded-2xl shadow-xl shadow-green-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                >
                  <span className="relative z-10 flex items-center justify-center gap-3">
                    <span className="text-2xl">🚪</span>
                    Join Room
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-green-400 opacity-0 group-hover:opacity-20 transition-opacity" />
                </motion.button>

                {/* Join Room Input */}
                <AnimatePresence>
                  {showJoinInput && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-5 border border-slate-700/50">
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          Enter 6-character room code
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={joinCode}
                            onChange={e => {
                              setJoinCode(e.target.value.toUpperCase().slice(0, 6));
                              setJoinError('');
                            }}
                            placeholder="ABC123"
                            maxLength={6}
                            className="flex-1 px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none text-white text-center font-mono text-2xl tracking-[0.3em] placeholder-slate-500 transition-all uppercase"
                          />
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={handleJoinRoom}
                            disabled={loading || joinCode.length < 6}
                            className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {loading ? '...' : 'Join'}
                          </motion.button>
                        </div>
                        {joinError && (
                          <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-red-400 text-sm mt-2"
                          >
                            {joinError}
                          </motion.p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-center gap-3 text-slate-400 mb-6"
              >
                <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                Setting up...
              </motion.div>
            )}

            {/* Features */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center mb-8"
            >
              {[
                { icon: '🎰', label: 'Free to Play' },
                { icon: '🔥', label: 'Real-time' },
                { icon: '📱', label: 'Any Device' },
                { icon: '🏆', label: 'Classic Rules' },
              ].map((feature, i) => (
                <div key={i} className="text-slate-400">
                  <div className="text-3xl mb-1">{feature.icon}</div>
                  <div className="text-sm">{feature.label}</div>
                </div>
              ))}
            </motion.div>

            {/* Disclaimer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl px-6 py-4"
            >
              <p className="text-slate-500 text-xs leading-relaxed">
                <span className="text-slate-400 font-medium">Disclaimer:</span>{' '}
                This website is for entertainment purposes only. No real money is involved. All gameplay uses virtual chips only.
              </p>
            </motion.div>
          </motion.div>
        </div>

        {/* Right Ad Panel */}
        <div className="hidden lg:block w-[200px] flex-shrink-0 sticky top-24">
          <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-2 min-h-[600px] flex items-center justify-center">
            <AdSense adSlot="0987654321" className="w-full" />
          </div>
        </div>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAction(null);
        }}
        onSuccess={handleAuthSuccess}
      />
    </main>
  );
}
