'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
    subscribeToTable,
    joinTable,
    toggleReady,
    updateTable,
    deleteField,
    Player,
    TableData
} from '@/lib/firebase';
import {
    createDeck,
    shuffleDeck,
    determineWinner,
    decideBotAction,
    generateBotPlayer,
    Card
} from '@/lib/poker';
import Table from '@/components/Table';
import Controls from '@/components/Controls';
import WaitingRoom from '@/components/WaitingRoom';
import AuthModal from '@/components/Auth';

export default function TablePage() {
    const params = useParams();
    const router = useRouter();
    const tableId = params.id as string;
    const { user, loading: authLoading } = useAuth();

    const [tableData, setTableData] = useState<TableData | null>(null);
    const [hasJoined, setHasJoined] = useState(false);
    const [processingAction, setProcessingAction] = useState(false);
    const isResetting = useRef(false);
    const resetTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Subscribe to table updates
    useEffect(() => {
        if (!tableId) return;

        const unsubscribe = subscribeToTable(tableId, (data) => {
            setTableData(data);
        });

        return () => {
            unsubscribe();
            // Cleanup any pending reset timeout
            if (resetTimeoutRef.current) {
                clearTimeout(resetTimeoutRef.current);
            }
        };
    }, [tableId]);

    // Join table when user is available
    useEffect(() => {
        if (!user || !tableData || hasJoined) return;

        const existingPlayer = tableData.players.find(p => p.uid === user.uid);
        if (existingPlayer) {
            setHasJoined(true);
            return;
        }

        const joinGame = async () => {
            try {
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
                setHasJoined(true);
            } catch (error) {
                console.error('Error joining table:', error);
            }
        };

        joinGame();
    }, [user, tableData, tableId, hasJoined]);

    // Add bots for computer mode
    useEffect(() => {
        if (!tableData || !hasJoined || !user) return;
        if (!tableData.botsEnabled) return;
        if (tableData.phase !== 'waiting') return;

        const humanPlayers = tableData.players.filter(p => !p.isBot);
        const botPlayers = tableData.players.filter(p => p.isBot);

        // Add bots if needed (up to 3 bots for a nice game)
        if (humanPlayers.length >= 1 && botPlayers.length < 3) {
            const addBot = async () => {
                const newBot = generateBotPlayer(botPlayers.length);
                const updatedPlayers = [...tableData.players, newBot];
                await updateTable(tableId, { players: updatedPlayers });
            };

            // Add bots with delay
            const timer = setTimeout(addBot, 500);
            return () => clearTimeout(timer);
        }
    }, [tableData, hasJoined, user, tableId]);

    // Check if all players are ready and start game
    useEffect(() => {
        if (!tableData || !hasJoined) return;
        if (tableData.phase !== 'waiting') return;
        if (tableData.players.length < 2) return;

        const allReady = tableData.players.every(p => p.ready);
        if (!allReady) return;

        // Start the game
        const startGame = async () => {
            const deck = shuffleDeck(createDeck());
            let deckIndex = 0;

            const numPlayers = tableData.players.length;
            const dealerIdx = tableData.dealerIndex;
            const smallBlindIdx = (dealerIdx + 1) % numPlayers;
            const bigBlindIdx = (dealerIdx + 2) % numPlayers;
            const utgIdx = (dealerIdx + 3) % numPlayers; // Under the gun

            const smallBlind = tableData.smallBlind || 10;
            const bigBlind = tableData.bigBlind || 20;

            // Deal 2 cards to each player and post blinds
            let pot = 0;
            const playersWithCards = tableData.players.map((player, idx) => {
                const hand = [deck[deckIndex++], deck[deckIndex++]];
                let currentBet = 0;
                let chips = player.chips;

                // Post small blind
                if (idx === smallBlindIdx) {
                    const sbAmount = Math.min(smallBlind, chips);
                    chips -= sbAmount;
                    currentBet = sbAmount;
                    pot += sbAmount;
                }
                // Post big blind
                else if (idx === bigBlindIdx) {
                    const bbAmount = Math.min(bigBlind, chips);
                    chips -= bbAmount;
                    currentBet = bbAmount;
                    pot += bbAmount;
                }

                return {
                    ...player,
                    hand,
                    folded: false,
                    currentBet,
                    chips,
                    hasActed: false
                };
            });

            const remainingDeck = deck.slice(deckIndex);

            await updateTable(tableId, {
                players: playersWithCards,
                deck: remainingDeck,
                phase: 'preflop',
                dealerIndex: dealerIdx,
                turnIndex: utgIdx,  // Action starts with player after big blind
                pot,
                currentBet: bigBlind,
                minRaise: bigBlind,
                communityCards: [],
                lastAction: `Blinds posted: ${playersWithCards[smallBlindIdx].name} (${smallBlind}), ${playersWithCards[bigBlindIdx].name} (${bigBlind})`
            });
        };

        startGame();
    }, [tableData, hasJoined, tableId]);

    // Handle bot turns
    useEffect(() => {
        if (!tableData || tableData.phase === 'waiting' || tableData.phase === 'showdown') return;
        if (processingAction) return;

        const currentPlayer = tableData.players[tableData.turnIndex];
        if (!currentPlayer || !currentPlayer.isBot || currentPlayer.folded) return;

        const executeBotAction = async () => {
            setProcessingAction(true);

            // Delay for realism
            await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

            const decision = decideBotAction(
                currentPlayer.hand as Card[],
                tableData.communityCards as Card[],
                tableData.currentBet,
                currentPlayer.currentBet || 0,
                tableData.pot,
                currentPlayer.chips
            );

            if (decision.action === 'fold') {
                await handleAction('fold', 0, currentPlayer);
            } else if (decision.action === 'call') {
                await handleAction('call', decision.amount, currentPlayer);
            } else {
                await handleAction('raise', decision.amount, currentPlayer);
            }

            setProcessingAction(false);
        };

        executeBotAction();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tableData, processingAction]);

    // Handle player actions
    const handleAction = useCallback(async (action: 'fold' | 'call' | 'raise' | 'check', amount: number, actingPlayer?: Player) => {
        if (!tableData || !user) return;

        const currentPlayer = actingPlayer || tableData.players[tableData.turnIndex];
        if (!actingPlayer && currentPlayer.uid !== user.uid) return;

        let updatedPlayers = [...tableData.players];
        let newPot = tableData.pot;
        let newCurrentBet = tableData.currentBet;
        let lastAction = '';

        const playerIndex = updatedPlayers.findIndex(p => p.uid === currentPlayer.uid);

        switch (action) {
            case 'fold':
                updatedPlayers[playerIndex] = { ...currentPlayer, folded: true, hasActed: true };
                lastAction = `${currentPlayer.name} folds`;
                break;

            case 'check':
                updatedPlayers[playerIndex] = { ...currentPlayer, hasActed: true };
                lastAction = `${currentPlayer.name} checks`;
                break;

            case 'call': {
                const toCall = tableData.currentBet - (currentPlayer.currentBet || 0);
                const actualCall = Math.min(toCall, currentPlayer.chips);
                updatedPlayers[playerIndex] = {
                    ...currentPlayer,
                    chips: currentPlayer.chips - actualCall,
                    currentBet: (currentPlayer.currentBet || 0) + actualCall,
                    hasActed: true
                };
                newPot += actualCall;
                lastAction = `${currentPlayer.name} calls ${actualCall}`;
                break;
            }

            case 'raise': {
                const raiseAmount = amount - (currentPlayer.currentBet || 0);
                const actualRaise = Math.min(raiseAmount, currentPlayer.chips);
                updatedPlayers[playerIndex] = {
                    ...currentPlayer,
                    chips: currentPlayer.chips - actualRaise,
                    currentBet: (currentPlayer.currentBet || 0) + actualRaise,
                    hasActed: true
                };
                newPot += actualRaise;
                newCurrentBet = amount;
                // Reset hasActed for other players since they need to respond to the raise
                updatedPlayers = updatedPlayers.map((p, i) =>
                    i === playerIndex ? p : { ...p, hasActed: p.folded ? true : false }
                );
                lastAction = `${currentPlayer.name} raises to ${amount}`;
                break;
            }
        }

        // Find next active player
        let nextTurnIndex = (tableData.turnIndex + 1) % updatedPlayers.length;
        let loopCount = 0;
        while (updatedPlayers[nextTurnIndex].folded && loopCount < updatedPlayers.length) {
            nextTurnIndex = (nextTurnIndex + 1) % updatedPlayers.length;
            loopCount++;
        }

        // Check if round is complete (everyone has acted and bets are equal)
        const activePlayers = updatedPlayers.filter(p => !p.folded);
        const allBetsEqual = activePlayers.every(p =>
            p.currentBet === newCurrentBet || p.chips === 0
        );

        // Check if only one player remains
        if (activePlayers.length === 1) {
            const winner = activePlayers[0];
            const winnerIndex = updatedPlayers.findIndex(p => p.uid === winner.uid);
            updatedPlayers[winnerIndex] = {
                ...winner,
                chips: winner.chips + newPot
            };

            await updateTable(tableId, {
                players: updatedPlayers,
                pot: 0,
                phase: 'showdown',
                winner: {
                    uid: winner.uid,
                    name: winner.name,
                    handDescription: `${winner.name} wins ${newPot} (everyone else folded)`
                },
                lastAction: `${winner.name} wins!`
            });

            // Reset after delay - use ref to prevent double reset
            if (!isResetting.current) {
                isResetting.current = true;
                if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
                resetTimeoutRef.current = setTimeout(() => {
                    resetForNextHand();
                    isResetting.current = false;
                }, 3000);
            }
            return;
        }

        // Check if we need to advance phase
        let newPhase = tableData.phase;
        let newCommunityCards = [...tableData.communityCards];
        let deck = [...tableData.deck];

        // Check if betting round is complete: all active players have acted AND bets are equal
        const everyoneActed = activePlayers.every(p => p.hasActed || p.chips === 0);
        const bettingComplete = everyoneActed && allBetsEqual;

        if (bettingComplete) {
            // Advance to next phase
            if (tableData.phase === 'preflop') {
                newPhase = 'flop';
                newCommunityCards = [deck[0], deck[1], deck[2]];
                deck = deck.slice(3);
            } else if (tableData.phase === 'flop') {
                newPhase = 'turn';
                newCommunityCards = [...tableData.communityCards, deck[0]];
                deck = deck.slice(1);
            } else if (tableData.phase === 'turn') {
                newPhase = 'river';
                newCommunityCards = [...tableData.communityCards, deck[0]];
                deck = deck.slice(1);
            } else if (tableData.phase === 'river') {
                // Showdown
                newPhase = 'showdown';

                // Determine winner
                const showdownPlayers = activePlayers.map(p => ({
                    uid: p.uid,
                    name: p.name,
                    holeCards: p.hand as Card[]
                }));

                const result = determineWinner(showdownPlayers, newCommunityCards as Card[]);

                if (result) {
                    const winnerIndex = updatedPlayers.findIndex(p => p.uid === result.winner.uid);
                    updatedPlayers[winnerIndex] = {
                        ...updatedPlayers[winnerIndex],
                        chips: updatedPlayers[winnerIndex].chips + newPot
                    };

                    await updateTable(tableId, {
                        players: updatedPlayers,
                        pot: 0,
                        phase: 'showdown',
                        communityCards: newCommunityCards,
                        deck,
                        winner: {
                            uid: result.winner.uid,
                            name: result.winner.name,
                            handDescription: result.description
                        },
                        lastAction: result.description
                    });

                    // Reset after delay - use ref to prevent double reset
                    if (!isResetting.current) {
                        isResetting.current = true;
                        if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
                        resetTimeoutRef.current = setTimeout(() => {
                            resetForNextHand();
                            isResetting.current = false;
                        }, 3000);
                    }
                    return;
                }
            }

            // Reset bets and hasActed for new betting round
            updatedPlayers = updatedPlayers.map(p => ({ ...p, currentBet: 0, hasActed: false }));
            newCurrentBet = 0;
            // Start from first active player after dealer
            const dealerIndex = tableData.dealerIndex;
            nextTurnIndex = (dealerIndex + 1) % updatedPlayers.length;
            while (updatedPlayers[nextTurnIndex].folded || updatedPlayers[nextTurnIndex].chips <= 0) {
                nextTurnIndex = (nextTurnIndex + 1) % updatedPlayers.length;
            }
        }

        await updateTable(tableId, {
            players: updatedPlayers,
            pot: newPot,
            currentBet: newCurrentBet,
            turnIndex: nextTurnIndex,
            phase: newPhase,
            communityCards: newCommunityCards,
            deck,
            lastAction
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tableData, user, tableId]);

    const resetForNextHand = useCallback(async () => {
        if (!tableData) return;

        // Filter out players with 0 chips (they're out!)
        const playersWithChips = tableData.players.filter(p => p.chips > 0);

        // Check if game is over (only one player left with chips)
        if (playersWithChips.length <= 1) {
            const gameWinner = playersWithChips[0];
            await updateTable(tableId, {
                players: tableData.players,
                phase: 'showdown',
                winner: {
                    uid: gameWinner?.uid || '',
                    name: gameWinner?.name || 'Unknown',
                    handDescription: gameWinner ? `${gameWinner.name} wins the game with ${gameWinner.chips} chips!` : 'Game Over'
                },
                lastAction: 'Game Over!'
            });
            return;
        }

        // Rotate dealer (skip eliminated players)
        let newDealerIndex = (tableData.dealerIndex + 1) % tableData.players.length;
        while (tableData.players[newDealerIndex].chips <= 0) {
            newDealerIndex = (newDealerIndex + 1) % tableData.players.length;
        }

        // Reset players for next hand - keep chips, mark all as ready for auto-start
        const resetPlayers = tableData.players.map(p => ({
            ...p,
            hand: [],
            folded: p.chips <= 0, // Bankrupt players are "folded"
            ready: p.chips > 0,   // Players with chips are auto-ready
            currentBet: 0
        }));

        // Create and shuffle new deck
        const { createDeck, shuffleDeck } = await import('@/lib/poker');
        const deck = shuffleDeck(createDeck());
        let deckIndex = 0;

        // Deal 2 cards to each player with chips
        const playersWithCards = resetPlayers.map(player => {
            if (player.chips <= 0) return player; // Skip bankrupt players
            const hand = [deck[deckIndex++], deck[deckIndex++]];
            return { ...player, hand, folded: false, currentBet: 0 };
        });

        const remainingDeck = deck.slice(deckIndex);

        // Find first active player after dealer
        let firstTurnIndex = (newDealerIndex + 1) % playersWithCards.length;
        while (playersWithCards[firstTurnIndex].chips <= 0) {
            firstTurnIndex = (firstTurnIndex + 1) % playersWithCards.length;
        }

        await updateTable(tableId, {
            players: playersWithCards,
            deck: remainingDeck,
            dealerIndex: newDealerIndex,
            turnIndex: firstTurnIndex,
            pot: 0,
            phase: 'preflop',
            communityCards: [],
            currentBet: 0,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            winner: deleteField() as any,
            lastAction: 'New hand dealt!'
        });
    }, [tableData, tableId]);

    const handleToggleReady = async () => {
        if (!user || !tableData) return;
        const currentPlayer = tableData.players.find(p => p.uid === user.uid);
        if (!currentPlayer) return;
        await toggleReady(tableId, user.uid, !currentPlayer.ready);
    };

    // Show auth modal if not logged in
    if (!user && !authLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
                <AuthModal
                    isOpen={true}
                    onClose={() => router.push('/')}
                    onSuccess={() => { }}
                />
            </div>
        );
    }

    // Loading state
    if (authLoading || !tableData) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <div className="text-white text-xl">Loading table...</div>
                </div>
            </div>
        );
    }

    // Waiting room
    if (tableData.phase === 'waiting') {
        return (
            <WaitingRoom
                players={tableData.players}
                currentUserId={user?.uid || ''}
                tableId={tableId}
                roomCode={tableData.roomCode || tableId.slice(0, 6).toUpperCase()}
                onToggleReady={handleToggleReady}
                botsEnabled={tableData.botsEnabled}
            />
        );
    }

    // Game in progress
    const currentPlayer = tableData.players.find(p => p.uid === user?.uid);
    const isCurrentTurn = tableData.players[tableData.turnIndex]?.uid === user?.uid;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Back button */}
            <button
                onClick={() => router.push('/')}
                className="fixed top-4 left-4 z-50 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors"
            >
                ← Leave Table
            </button>

            {/* Table */}
            <div className="h-screen pt-16 pb-32">
                <Table tableData={tableData} currentUserId={user?.uid || ''} />
            </div>

            {/* Controls */}
            {currentPlayer && !currentPlayer.folded && tableData.phase !== 'showdown' && (
                <Controls
                    isCurrentTurn={isCurrentTurn}
                    currentBet={tableData.currentBet}
                    playerBet={currentPlayer.currentBet || 0}
                    playerChips={currentPlayer.chips}
                    pot={tableData.pot}
                    minRaise={tableData.minRaise}
                    onFold={() => handleAction('fold', 0)}
                    onCall={() => handleAction('call', tableData.currentBet - (currentPlayer.currentBet || 0))}
                    onRaise={(amount) => handleAction('raise', amount)}
                    onCheck={() => handleAction('check', 0)}
                    disabled={processingAction}
                />
            )}
        </div>
    );
}
