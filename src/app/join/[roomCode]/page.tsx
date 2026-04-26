'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { findTableByRoomCode } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import AuthModal from '@/components/Auth';
import { motion } from 'framer-motion';

export default function JoinByCodePage() {
    const params = useParams();
    const router = useRouter();
    const roomCode = (params.roomCode as string).toUpperCase();
    const { user, loading: authLoading } = useAuth();

    const [status, setStatus] = useState<'loading' | 'not-found' | 'redirecting' | 'auth-required'>('loading');
    const [showAuth, setShowAuth] = useState(false);

    useEffect(() => {
        if (authLoading) return;

        if (!user) {
            setStatus('auth-required');
            setShowAuth(true);
            return;
        }

        // Look up the table by room code
        const lookup = async () => {
            try {
                const result = await findTableByRoomCode(roomCode);
                if (result) {
                    setStatus('redirecting');
                    router.push(`/table/${result.tableId}`);
                } else {
                    setStatus('not-found');
                }
            } catch (error) {
                console.error('Error finding room:', error);
                setStatus('not-found');
            }
        };

        lookup();
    }, [roomCode, router, user, authLoading]);

    const handleAuthSuccess = async () => {
        setShowAuth(false);
        setStatus('loading');
        // After auth, the useEffect will re-run and look up the room
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 max-w-md w-full border border-amber-500/20 text-center"
            >
                {status === 'loading' && (
                    <>
                        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-white mb-2">Finding Room</h2>
                        <p className="text-slate-400">Looking up room <span className="text-amber-400 font-mono font-bold">{roomCode}</span>...</p>
                    </>
                )}

                {status === 'redirecting' && (
                    <>
                        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-white mb-2">Room Found!</h2>
                        <p className="text-slate-400">Joining room <span className="text-amber-400 font-mono font-bold">{roomCode}</span>...</p>
                    </>
                )}

                {status === 'not-found' && (
                    <>
                        <div className="text-5xl mb-4">😕</div>
                        <h2 className="text-xl font-bold text-white mb-2">Room Not Found</h2>
                        <p className="text-slate-400 mb-6">
                            No room with code <span className="text-red-400 font-mono font-bold">{roomCode}</span> was found.
                            It may have expired or the code might be incorrect.
                        </p>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => router.push('/')}
                            className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold rounded-lg transition-all"
                        >
                            Go Home
                        </motion.button>
                    </>
                )}

                {status === 'auth-required' && (
                    <>
                        <div className="text-5xl mb-4">🔐</div>
                        <h2 className="text-xl font-bold text-white mb-2">Sign In Required</h2>
                        <p className="text-slate-400 mb-6">
                            You need to sign in to join room <span className="text-amber-400 font-mono font-bold">{roomCode}</span>.
                        </p>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowAuth(true)}
                            className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold rounded-lg transition-all"
                        >
                            Sign In
                        </motion.button>
                    </>
                )}
            </motion.div>

            <AuthModal
                isOpen={showAuth}
                onClose={() => setShowAuth(false)}
                onSuccess={handleAuthSuccess}
            />
        </div>
    );
}
