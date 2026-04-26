'use client';

import { motion } from 'framer-motion';
import { Player } from '@/lib/firebase';
import { useState } from 'react';

interface WaitingRoomProps {
    players: Player[];
    currentUserId: string;
    tableId: string;
    roomCode: string;
    onToggleReady: () => void;
    botsEnabled: boolean;
}

export default function WaitingRoom({
    players,
    currentUserId,
    tableId: _tableId,
    roomCode,
    onToggleReady,
    botsEnabled
}: WaitingRoomProps) {
    void _tableId; // Reserved for future use
    const currentPlayer = players.find(p => p.uid === currentUserId);
    const isReady = currentPlayer?.ready || false;
    const allReady = players.length >= 2 && players.every(p => p.ready);
    const [copied, setCopied] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    const inviteLink = typeof window !== 'undefined'
        ? `${window.location.origin}/join/${roomCode}`
        : '';

    const copyCode = () => {
        navigator.clipboard.writeText(roomCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const copyInviteLink = () => {
        navigator.clipboard.writeText(inviteLink);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 max-w-lg w-full border border-amber-500/20"
            >
                <h1 className="text-3xl font-bold text-center mb-2 bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                    Waiting Room
                </h1>
                <p className="text-slate-400 text-center mb-6">
                    {botsEnabled ? 'Playing vs Computer' : 'Playing with Friends'}
                </p>

                {/* Room Code Display (for all modes) */}
                <div className="mb-6">
                    <div className="bg-slate-900/60 rounded-xl p-4 text-center">
                        <p className="text-slate-400 text-xs uppercase tracking-wider mb-2">Room Code</p>
                        <div className="text-3xl sm:text-4xl font-mono font-black text-amber-400 tracking-[0.3em] select-all mb-3">
                            {roomCode}
                        </div>
                        {!botsEnabled && (
                            <div className="flex flex-col sm:flex-row gap-2 justify-center">
                                <button
                                    onClick={copyCode}
                                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-lg transition-colors text-sm"
                                >
                                    {copied ? '✓ Copied!' : '📋 Copy Code'}
                                </button>
                                <button
                                    onClick={copyInviteLink}
                                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors text-sm"
                                >
                                    {copiedLink ? '✓ Copied!' : '🔗 Copy Invite Link'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Players List */}
                <div className="mb-6">
                    <h3 className="text-lg font-semibold text-slate-200 mb-3">
                        Players ({players.length}/6)
                    </h3>
                    <div className="space-y-2">
                        {players.map((player, index) => (
                            <motion.div
                                key={player.uid}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`flex items-center justify-between p-3 rounded-lg ${player.ready
                                        ? 'bg-green-500/20 border border-green-500/30'
                                        : 'bg-slate-700/50 border border-slate-600/50'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${player.isBot
                                            ? 'bg-purple-500/30 text-purple-400'
                                            : 'bg-amber-500/30 text-amber-400'
                                        }`}>
                                        {player.isBot ? '🤖' : player.name[0].toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-medium text-white">
                                            {player.name}
                                            {player.uid === currentUserId && (
                                                <span className="text-amber-400 text-sm ml-2">(You)</span>
                                            )}
                                        </p>
                                        <p className="text-sm text-slate-400">
                                            {player.isBot ? 'Bot' : 'Player'} • {player.chips} chips
                                        </p>
                                    </div>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-sm font-medium ${player.ready
                                        ? 'bg-green-500 text-white'
                                        : 'bg-slate-600 text-slate-300'
                                    }`}>
                                    {player.ready ? 'Ready' : 'Not Ready'}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Status Messages */}
                <div className="text-center mb-6">
                    {players.length < 2 ? (
                        <p className="text-amber-400">
                            {botsEnabled
                                ? 'Adding bots to the table...'
                                : 'Waiting for more players to join...'}
                        </p>
                    ) : allReady ? (
                        <motion.p
                            initial={{ scale: 0.9 }}
                            animate={{ scale: [1, 1.05, 1] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            className="text-green-400 font-bold text-lg"
                        >
                            Starting game...
                        </motion.p>
                    ) : (
                        <p className="text-slate-400">
                            Waiting for all players to ready up ({players.filter(p => p.ready).length}/{players.length})
                        </p>
                    )}
                </div>

                {/* Ready Button */}
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onToggleReady}
                    disabled={players.length < 2 && !botsEnabled}
                    className={`w-full py-4 px-6 rounded-lg font-bold text-lg transition-all ${isReady
                            ? 'bg-red-500 hover:bg-red-600 text-white'
                            : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                    {isReady ? 'Cancel Ready' : "I'm Ready!"}
                </motion.button>
            </motion.div>
        </div>
    );
}
