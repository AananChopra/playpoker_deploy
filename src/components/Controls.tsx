'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface ControlsProps {
    isCurrentTurn: boolean;
    currentBet: number;
    playerBet: number;
    playerChips: number;
    pot: number;
    minRaise: number;
    onFold: () => void;
    onCall: () => void;
    onRaise: (amount: number) => void;
    onCheck: () => void;
    disabled?: boolean;
}

export default function Controls({
    isCurrentTurn,
    currentBet,
    playerBet,
    playerChips,
    pot,
    minRaise,
    onFold,
    onCall,
    onRaise,
    onCheck,
    disabled = false
}: ControlsProps) {
    const toCall = currentBet - playerBet;
    const canCheck = toCall === 0;
    const minRaiseAmount = currentBet + minRaise;
    const [raiseAmount, setRaiseAmount] = useState(minRaiseAmount);

    if (!isCurrentTurn) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-sm border-t border-slate-700 p-3 sm:p-4"
            >
                <div className="max-w-4xl mx-auto text-center text-slate-400 text-sm sm:text-base">
                    Waiting for other players...
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-slate-900 via-slate-900/95 to-transparent pt-4 sm:pt-8 pb-3 sm:pb-4 px-2 sm:px-4"
        >
            <div className="max-w-4xl mx-auto">
                {/* Pot and bet info */}
                <div className="flex justify-center gap-2 sm:gap-6 mb-3 sm:mb-4 text-xs sm:text-sm">
                    <div className="bg-slate-800/50 px-2 sm:px-4 py-1 sm:py-2 rounded-lg">
                        <span className="text-slate-400">Pot: </span>
                        <span className="text-amber-400 font-bold">{pot}</span>
                    </div>
                    {toCall > 0 && (
                        <div className="bg-slate-800/50 px-2 sm:px-4 py-1 sm:py-2 rounded-lg">
                            <span className="text-slate-400">Call: </span>
                            <span className="text-green-400 font-bold">{toCall}</span>
                        </div>
                    )}
                    <div className="bg-slate-800/50 px-2 sm:px-4 py-1 sm:py-2 rounded-lg">
                        <span className="text-slate-400">Chips: </span>
                        <span className="text-white font-bold">{playerChips}</span>
                    </div>
                </div>

                {/* Action Buttons - Mobile Optimized */}
                <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:justify-center sm:gap-3">
                    {/* Fold Button */}
                    <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={onFold}
                        disabled={disabled}
                        className="px-3 sm:px-8 py-2 sm:py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-sm sm:text-base rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Fold
                    </motion.button>

                    {/* Check/Call Button */}
                    {canCheck ? (
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={onCheck}
                            disabled={disabled}
                            className="px-3 sm:px-8 py-2 sm:py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Check
                        </motion.button>
                    ) : (
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={onCall}
                            disabled={disabled || toCall > playerChips}
                            className="px-3 sm:px-8 py-2 sm:py-3 bg-green-600 hover:bg-green-700 text-white font-bold text-sm sm:text-base rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Call {toCall}
                        </motion.button>
                    )}

                    {/* All-In Button */}
                    {playerChips > 0 && (
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onRaise(playerChips + playerBet)}
                            disabled={disabled}
                            className="px-3 sm:px-8 py-2 sm:py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold text-sm sm:text-base rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            All-In
                        </motion.button>
                    )}
                </div>

                {/* Raise Section - Second Row on Mobile */}
                {playerChips > toCall && (
                    <div className="flex items-center justify-center gap-2 mt-3">
                        <input
                            type="range"
                            min={minRaiseAmount}
                            max={playerChips + playerBet}
                            value={raiseAmount}
                            onChange={(e) => setRaiseAmount(parseInt(e.target.value))}
                            className="w-24 sm:w-32 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                        />
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onRaise(raiseAmount)}
                            disabled={disabled}
                            className="px-4 sm:px-8 py-2 sm:py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold text-sm sm:text-base rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Raise {raiseAmount}
                        </motion.button>
                    </div>
                )}
            </div>
        </motion.div>
    );
}
