'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Player, TableData } from '@/lib/firebase';
import Card, { MiniCard } from './Card';

interface TableProps {
    tableData: TableData;
    currentUserId: string;
}

// Position players around the table - mobile optimized
function getPlayerPosition(index: number, totalPlayers: number, isCurrent: boolean): { x: string; y: string } {
    // Positions for 6 players around oval table - adjusted for mobile
    const positions = [
        { x: '50%', y: '90%' },   // Bottom center (current player)
        { x: '5%', y: '60%' },    // Bottom left
        { x: '5%', y: '30%' },    // Top left
        { x: '50%', y: '8%' },    // Top center
        { x: '95%', y: '30%' },   // Top right
        { x: '95%', y: '60%' },   // Bottom right
    ];

    if (isCurrent) {
        return positions[0];
    }

    // Distribute other players
    return positions[index % positions.length] || positions[1];
}

interface PlayerSeatProps {
    player: Player;
    position: { x: string; y: string };
    isDealer: boolean;
    isCurrentTurn: boolean;
    isCurrentUser: boolean;
    showCards: boolean;
    phase: string;
}

function PlayerSeat({ player, position, isDealer, isCurrentTurn, isCurrentUser, showCards, phase }: PlayerSeatProps) {
    const showdown = phase === 'showdown';

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: position.x, top: position.y }}
        >
            <motion.div
                animate={{
                    boxShadow: isCurrentTurn
                        ? '0 0 30px rgba(251, 191, 36, 0.6)'
                        : 'none'
                }}
                className={`relative bg-slate-800/90 backdrop-blur-sm rounded-lg p-2 sm:p-3 border-2 min-w-[80px] sm:min-w-[100px] ${isCurrentTurn
                    ? 'border-amber-400'
                    : player.folded
                        ? 'border-red-500/50 opacity-60'
                        : 'border-slate-600'
                    }`}
            >
                {/* Dealer chip */}
                {isDealer && (
                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center text-xs font-bold text-black shadow-lg">
                        D
                    </div>
                )}

                {/* Player cards */}
                {player.hand && player.hand.length > 0 && !player.folded && (
                    <div className="flex gap-1 mb-2 justify-center">
                        {player.hand.map((card, i) => (
                            <MiniCard
                                key={i}
                                card={card}
                                faceUp={isCurrentUser || showdown || showCards}
                            />
                        ))}
                    </div>
                )}

                {/* Player info */}
                <div className="flex items-center gap-1 sm:gap-2">
                    <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold flex-shrink-0 ${player.isBot
                        ? 'bg-purple-500/30 text-purple-400'
                        : 'bg-amber-500/30 text-amber-400'
                        }`}>
                        {player.isBot ? '🤖' : player.name[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="font-medium text-white text-xs sm:text-sm truncate max-w-[60px] sm:max-w-[80px]">
                            {player.name}
                        </p>
                        <p className="text-[10px] sm:text-xs text-slate-400">
                            {player.chips}
                        </p>
                    </div>
                </div>

                {/* Current bet */}
                {player.currentBet && player.currentBet > 0 && (
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full"
                    >
                        {player.currentBet}
                    </motion.div>
                )}

                {/* Status indicators */}
                {player.folded && (
                    <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center">
                        <span className="text-red-400 font-bold text-sm">FOLDED</span>
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
}

export default function Table({ tableData, currentUserId }: TableProps) {
    const { players, communityCards, pot, phase, dealerIndex, turnIndex, winner, lastAction } = tableData;

    // Reorder players so current user is first
    const currentUserIndex = players.findIndex(p => p.uid === currentUserId);
    const orderedPlayers = currentUserIndex !== -1
        ? [...players.slice(currentUserIndex), ...players.slice(0, currentUserIndex)]
        : players;

    return (
        <div className="relative w-full h-full min-h-[400px] sm:min-h-[500px]">
            {/* Poker Table */}
            <div className="absolute inset-4 sm:inset-8">
                {/* Outer rim */}
                <div className="absolute inset-0 bg-amber-900/80 rounded-[50%] shadow-2xl" />

                {/* Felt surface */}
                <div className="absolute inset-3 bg-gradient-to-br from-green-800 via-green-700 to-green-800 rounded-[50%] shadow-inner">
                    {/* Inner line */}
                    <div className="absolute inset-8 border-2 border-green-600/50 rounded-[50%]" />

                    {/* POKER logo */}
                    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 text-green-600/30 font-bold text-lg sm:text-4xl tracking-widest">
                        POKER
                    </div>

                    {/* Community Cards */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <div className="flex gap-1 sm:gap-2 justify-center">
                            {communityCards.map((card, i) => (
                                <Card key={`community-${i}`} card={card} delay={i * 0.15} small />
                            ))}
                        </div>

                        {/* Pot */}
                        {pot > 0 && (
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="mt-4 text-center"
                            >
                                <div className="inline-block bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full">
                                    <span className="text-slate-300 text-sm">Pot: </span>
                                    <span className="text-amber-400 font-bold text-lg">{pot}</span>
                                </div>
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>

            {/* Player Seats */}
            <div className="absolute inset-0">
                {orderedPlayers.map((player, index) => {
                    const isCurrentUser = player.uid === currentUserId;
                    const originalIndex = players.findIndex(p => p.uid === player.uid);
                    const isDealer = originalIndex === dealerIndex;
                    const isCurrentTurn = originalIndex === turnIndex && phase !== 'waiting' && phase !== 'showdown';

                    return (
                        <PlayerSeat
                            key={player.uid}
                            player={player}
                            position={getPlayerPosition(index, orderedPlayers.length, isCurrentUser)}
                            isDealer={isDealer}
                            isCurrentTurn={isCurrentTurn}
                            isCurrentUser={isCurrentUser}
                            showCards={false}
                            phase={phase}
                        />
                    );
                })}
            </div>

            {/* Winner announcement */}
            <AnimatePresence>
                {winner && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        className="absolute inset-0 flex items-center justify-center z-50"
                    >
                        <motion.div
                            animate={{
                                boxShadow: ['0 0 20px rgba(251, 191, 36, 0.5)', '0 0 60px rgba(251, 191, 36, 0.8)', '0 0 20px rgba(251, 191, 36, 0.5)']
                            }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            className="bg-gradient-to-r from-amber-600 to-yellow-500 text-black font-bold text-sm sm:text-xl px-4 sm:px-8 py-2 sm:py-4 rounded-xl sm:rounded-2xl shadow-2xl max-w-[90vw] text-center"
                        >
                            🏆 {winner.handDescription}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Last action indicator */}
            {lastAction && phase !== 'waiting' && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2">
                    <div className="bg-slate-800/90 backdrop-blur-sm px-4 py-2 rounded-full text-slate-300 text-sm">
                        {lastAction}
                    </div>
                </div>
            )}

            {/* Phase indicator */}
            <div className="absolute top-4 right-4">
                <div className={`px-4 py-2 rounded-full text-sm font-medium ${phase === 'waiting' ? 'bg-slate-600 text-slate-300' :
                    phase === 'showdown' ? 'bg-amber-500 text-black' :
                        'bg-green-600 text-white'
                    }`}>
                    {phase.charAt(0).toUpperCase() + phase.slice(1)}
                </div>
            </div>
        </div>
    );
}
