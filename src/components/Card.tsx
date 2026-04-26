'use client';

import { motion } from 'framer-motion';
import { SUIT_SYMBOLS } from '@/lib/poker';

interface CardProps {
    card: string;
    faceUp?: boolean;
    delay?: number;
    small?: boolean;
}

const SUIT_COLORS: Record<string, string> = {
    's': 'text-slate-900',
    'c': 'text-slate-900',
    'h': 'text-red-600',
    'd': 'text-red-600'
};

export default function Card({ card, faceUp = true, delay = 0, small = false }: CardProps) {
    const rank = card[0];
    const suit = card[1] as 's' | 'h' | 'd' | 'c';
    const displayRank = rank === 'T' ? '10' : rank;

    const sizeClasses = small
        ? 'w-10 h-14 sm:w-12 sm:h-16'
        : 'w-14 h-20 sm:w-16 sm:h-24';

    // Simple card without 3D transforms to avoid bugs
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.5, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
                type: 'spring',
                stiffness: 300,
                damping: 20,
                delay
            }}
            className={`${sizeClasses} relative`}
        >
            {faceUp ? (
                // Card Front
                <div className={`w-full h-full bg-white rounded-md shadow-lg border border-slate-300 flex flex-col ${SUIT_COLORS[suit]} overflow-hidden`}>
                    {/* Top left */}
                    <div className="flex-shrink-0 px-1 pt-0.5">
                        <div className={`font-bold leading-none ${small ? 'text-xs' : 'text-sm sm:text-base'}`}>
                            {displayRank}
                        </div>
                        <div className={`leading-none ${small ? 'text-xs' : 'text-sm'}`}>
                            {SUIT_SYMBOLS[suit]}
                        </div>
                    </div>

                    {/* Center suit */}
                    <div className="flex-1 flex items-center justify-center">
                        <span className={`${small ? 'text-xl' : 'text-2xl sm:text-3xl'}`}>
                            {SUIT_SYMBOLS[suit]}
                        </span>
                    </div>

                    {/* Bottom right (rotated) */}
                    <div className="flex-shrink-0 px-1 pb-0.5 self-end rotate-180">
                        <div className={`font-bold leading-none ${small ? 'text-xs' : 'text-sm sm:text-base'}`}>
                            {displayRank}
                        </div>
                        <div className={`leading-none ${small ? 'text-xs' : 'text-sm'}`}>
                            {SUIT_SYMBOLS[suit]}
                        </div>
                    </div>
                </div>
            ) : (
                // Card Back
                <div className="w-full h-full bg-gradient-to-br from-blue-700 to-blue-900 rounded-md shadow-lg border border-blue-600 flex items-center justify-center">
                    <div className="w-3/4 h-3/4 bg-gradient-to-br from-amber-500/30 to-amber-600/30 rounded border border-amber-500/50 flex items-center justify-center">
                        <span className="text-amber-400/80 font-bold text-[8px] sm:text-xs">♠♣</span>
                    </div>
                </div>
            )}
        </motion.div>
    );
}

// Mini card for showing in player seats
export function MiniCard({ card, faceUp = true }: { card: string; faceUp?: boolean }) {
    const rank = card[0];
    const suit = card[1] as 's' | 'h' | 'd' | 'c';
    const displayRank = rank === 'T' ? '10' : rank;

    if (!faceUp) {
        return (
            <div className="w-7 h-10 sm:w-8 sm:h-11 bg-gradient-to-br from-blue-700 to-blue-900 rounded shadow border border-blue-600 flex items-center justify-center">
                <div className="w-4 h-6 sm:w-5 sm:h-7 bg-amber-500/30 rounded-sm border border-amber-500/50"></div>
            </div>
        );
    }

    return (
        <div className={`w-7 h-10 sm:w-8 sm:h-11 bg-white rounded shadow flex flex-col items-center justify-center text-[10px] sm:text-xs font-bold ${SUIT_COLORS[suit]} border border-slate-300`}>
            <span>{displayRank}</span>
            <span className="text-xs sm:text-sm">{SUIT_SYMBOLS[suit]}</span>
        </div>
    );
}
