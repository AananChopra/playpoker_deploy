// Card representation: "As" = Ace of spades, "Kh" = King of hearts, etc.
// Suits: s=spades, h=hearts, d=diamonds, c=clubs
// Ranks: A, 2, 3, 4, 5, 6, 7, 8, 9, T, J, Q, K

const SUITS = ['s', 'h', 'd', 'c'] as const;
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;

export type Suit = typeof SUITS[number];
export type Rank = typeof RANKS[number];
export type Card = `${Rank}${Suit}`;

export const RANK_VALUES: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export const RANK_NAMES: Record<Rank, string> = {
  '2': 'Two', '3': 'Three', '4': 'Four', '5': 'Five', '6': 'Six',
  '7': 'Seven', '8': 'Eight', '9': 'Nine', 'T': 'Ten',
  'J': 'Jack', 'Q': 'Queen', 'K': 'King', 'A': 'Ace'
};

export const SUIT_NAMES: Record<Suit, string> = {
  's': 'Spades', 'h': 'Hearts', 'd': 'Diamonds', 'c': 'Clubs'
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  's': '♠', 'h': '♥', 'd': '♦', 'c': '♣'
};

// Create a standard 52-card deck
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(`${rank}${suit}` as Card);
    }
  }
  return deck;
}

// Fisher-Yates shuffle
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Parse a card string into rank and suit
export function parseCard(card: string): { rank: Rank; suit: Suit } {
  return {
    rank: card[0] as Rank,
    suit: card[1] as Suit
  };
}

// Hand ranking types
export enum HandRank {
  HIGH_CARD = 1,
  PAIR = 2,
  TWO_PAIR = 3,
  THREE_OF_A_KIND = 4,
  STRAIGHT = 5,
  FLUSH = 6,
  FULL_HOUSE = 7,
  FOUR_OF_A_KIND = 8,
  STRAIGHT_FLUSH = 9,
  ROYAL_FLUSH = 10
}

export interface HandResult {
  rank: HandRank;
  rankName: string;
  description: string;
  cards: Card[];
  score: number;
}

// Get all 5-card combinations from 7 cards
function getCombinations(cards: Card[], k: number): Card[][] {
  const result: Card[][] = [];

  function combine(start: number, combo: Card[]) {
    if (combo.length === k) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i < cards.length; i++) {
      combo.push(cards[i]);
      combine(i + 1, combo);
      combo.pop();
    }
  }

  combine(0, []);
  return result;
}

// Check if cards form a flush
function isFlush(cards: Card[]): boolean {
  const suit = parseCard(cards[0]).suit;
  return cards.every(c => parseCard(c).suit === suit);
}

// Check if cards form a straight (returns high card value or 0)
function getStraightHighCard(cards: Card[]): number {
  const values = cards.map(c => RANK_VALUES[parseCard(c).rank]).sort((a, b) => a - b);

  // Check for A-2-3-4-5 (wheel)
  if (values[0] === 2 && values[1] === 3 && values[2] === 4 && values[3] === 5 && values[4] === 14) {
    return 5;
  }

  // Check for regular straight
  for (let i = 0; i < 4; i++) {
    if (values[i + 1] - values[i] !== 1) return 0;
  }

  return values[4];
}

// Count occurrences of each rank
function getRankCounts(cards: Card[]): Map<Rank, number> {
  const counts = new Map<Rank, number>();
  for (const card of cards) {
    const rank = parseCard(card).rank;
    counts.set(rank, (counts.get(rank) || 0) + 1);
  }
  return counts;
}

// Convert a numeric value to rank name
function valueToRankName(value: number): string {
  if (value === 14) return 'Ace';
  if (value === 13) return 'King';
  if (value === 12) return 'Queen';
  if (value === 11) return 'Jack';
  if (value === 10) return 'Ten';
  if (value === 9) return 'Nine';
  if (value === 8) return 'Eight';
  if (value === 7) return 'Seven';
  if (value === 6) return 'Six';
  if (value === 5) return 'Five';
  if (value === 4) return 'Four';
  if (value === 3) return 'Three';
  return 'Two';
}

// Evaluate a 5-card hand
function evaluate5CardHand(cards: Card[]): HandResult {
  const flush = isFlush(cards);
  const straightHigh = getStraightHighCard(cards);
  const counts = getRankCounts(cards);
  const countValues = Array.from(counts.values()).sort((a, b) => b - a);
  const countEntries = Array.from(counts.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return RANK_VALUES[b[0]] - RANK_VALUES[a[0]];
  });

  // Royal Flush
  if (flush && straightHigh === 14) {
    return {
      rank: HandRank.ROYAL_FLUSH,
      rankName: 'Royal Flush',
      description: 'Royal Flush',
      cards,
      score: 10000000
    };
  }

  // Straight Flush
  if (flush && straightHigh > 0) {
    return {
      rank: HandRank.STRAIGHT_FLUSH,
      rankName: 'Straight Flush',
      description: 'Straight Flush, ' + valueToRankName(straightHigh) + ' high',
      cards,
      score: 9000000 + straightHigh
    };
  }

  // Four of a Kind
  if (countValues[0] === 4) {
    const quadRank = countEntries[0][0];
    return {
      rank: HandRank.FOUR_OF_A_KIND,
      rankName: 'Four of a Kind',
      description: 'Four ' + RANK_NAMES[quadRank] + 's',
      cards,
      score: 8000000 + RANK_VALUES[quadRank] * 100
    };
  }

  // Full House
  if (countValues[0] === 3 && countValues[1] === 2) {
    const threeRank = countEntries[0][0];
    const twoRank = countEntries[1][0];
    return {
      rank: HandRank.FULL_HOUSE,
      rankName: 'Full House',
      description: 'Full House, ' + RANK_NAMES[threeRank] + 's over ' + RANK_NAMES[twoRank] + 's',
      cards,
      score: 7000000 + RANK_VALUES[threeRank] * 100 + RANK_VALUES[twoRank]
    };
  }

  // Flush
  if (flush) {
    const values = cards.map(c => RANK_VALUES[parseCard(c).rank]).sort((a, b) => b - a);
    return {
      rank: HandRank.FLUSH,
      rankName: 'Flush',
      description: 'Flush, ' + RANK_NAMES[countEntries[0][0]] + ' high',
      cards,
      score: 6000000 + values[0] * 10000 + values[1] * 1000 + values[2] * 100 + values[3] * 10 + values[4]
    };
  }

  // Straight
  if (straightHigh > 0) {
    return {
      rank: HandRank.STRAIGHT,
      rankName: 'Straight',
      description: 'Straight, ' + valueToRankName(straightHigh) + ' high',
      cards,
      score: 5000000 + straightHigh
    };
  }

  // Three of a Kind
  if (countValues[0] === 3) {
    const threeRank = countEntries[0][0];
    return {
      rank: HandRank.THREE_OF_A_KIND,
      rankName: 'Three of a Kind',
      description: 'Three ' + RANK_NAMES[threeRank] + 's',
      cards,
      score: 4000000 + RANK_VALUES[threeRank] * 100
    };
  }

  // Two Pair
  if (countValues[0] === 2 && countValues[1] === 2) {
    const highPair = countEntries[0][0];
    const lowPair = countEntries[1][0];
    return {
      rank: HandRank.TWO_PAIR,
      rankName: 'Two Pair',
      description: 'Two Pair, ' + RANK_NAMES[highPair] + 's and ' + RANK_NAMES[lowPair] + 's',
      cards,
      score: 3000000 + RANK_VALUES[highPair] * 100 + RANK_VALUES[lowPair]
    };
  }

  // Pair
  if (countValues[0] === 2) {
    const pairRank = countEntries[0][0];
    return {
      rank: HandRank.PAIR,
      rankName: 'Pair',
      description: 'Pair of ' + RANK_NAMES[pairRank] + 's',
      cards,
      score: 2000000 + RANK_VALUES[pairRank] * 100
    };
  }

  // High Card
  const values = cards.map(c => RANK_VALUES[parseCard(c).rank]).sort((a, b) => b - a);
  const highRank = countEntries[0][0];
  return {
    rank: HandRank.HIGH_CARD,
    rankName: 'High Card',
    description: RANK_NAMES[highRank] + ' high',
    cards,
    score: 1000000 + values[0] * 10000 + values[1] * 1000 + values[2] * 100 + values[3] * 10 + values[4]
  };
}

// Evaluate the best 5-card hand from hole cards + community cards
export function evaluateHand(holeCards: Card[], communityCards: Card[]): HandResult {
  const allCards = [...holeCards, ...communityCards];

  if (allCards.length < 5) {
    return {
      rank: HandRank.HIGH_CARD,
      rankName: 'High Card',
      description: 'Not enough cards',
      cards: allCards as Card[],
      score: 0
    };
  }

  const combinations = getCombinations(allCards, 5);
  let bestHand: HandResult | null = null;

  for (const combo of combinations) {
    const result = evaluate5CardHand(combo);
    if (!bestHand || result.score > bestHand.score) {
      bestHand = result;
    }
  }

  return bestHand!;
}

// Compare two hands, returns positive if hand1 wins, negative if hand2 wins, 0 if tie
export function compareHands(hand1: HandResult, hand2: HandResult): number {
  return hand1.score - hand2.score;
}

// Determine the winner among multiple players
export interface PlayerHand {
  uid: string;
  name: string;
  holeCards: Card[];
  handResult?: HandResult;
}

export function determineWinner(
  players: PlayerHand[],
  communityCards: Card[]
): { winner: PlayerHand; description: string } | null {
  if (players.length === 0) return null;

  // Evaluate all hands
  const evaluated = players.map(p => ({
    ...p,
    handResult: evaluateHand(p.holeCards, communityCards)
  }));

  // Find the best hand
  let winner = evaluated[0];
  for (let i = 1; i < evaluated.length; i++) {
    if (compareHands(evaluated[i].handResult!, winner.handResult!) > 0) {
      winner = evaluated[i];
    }
  }

  return {
    winner,
    description: winner.name + ' wins with ' + winner.handResult!.description
  };
}

// Bot AI: Evaluate hand strength and decide action
export function evaluateBotHandStrength(holeCards: Card[], communityCards: Card[]): 'weak' | 'medium' | 'strong' {
  if (communityCards.length === 0) {
    // Preflop evaluation based on hole cards
    const c1 = parseCard(holeCards[0]);
    const c2 = parseCard(holeCards[1]);
    const v1 = RANK_VALUES[c1.rank];
    const v2 = RANK_VALUES[c2.rank];
    const isPair = c1.rank === c2.rank;
    const isSuited = c1.suit === c2.suit;
    const highCard = Math.max(v1, v2);
    const gap = Math.abs(v1 - v2);

    // Premium hands
    if (isPair && highCard >= 10) return 'strong';
    if (highCard === 14 && Math.min(v1, v2) >= 10) return 'strong';

    // Good hands
    if (isPair && highCard >= 7) return 'medium';
    if (isSuited && highCard >= 10 && gap <= 3) return 'medium';
    if (highCard >= 12 && Math.min(v1, v2) >= 8) return 'medium';

    return 'weak';
  }

  // Post-flop evaluation
  const result = evaluateHand(holeCards, communityCards);

  if (result.rank >= HandRank.STRAIGHT) return 'strong';
  if (result.rank >= HandRank.TWO_PAIR) return 'medium';
  if (result.rank === HandRank.PAIR) {
    // Check if it's a top pair or better
    const communityRanks = communityCards.map(c => RANK_VALUES[parseCard(c).rank]);
    const maxCommunityRank = Math.max(...communityRanks);
    const holeRanks = holeCards.map(c => RANK_VALUES[parseCard(c).rank]);
    if (holeRanks.some(r => r >= maxCommunityRank)) return 'medium';
  }

  return 'weak';
}

// Bot decides what action to take
export function decideBotAction(
  holeCards: Card[],
  communityCards: Card[],
  currentBet: number,
  playerBet: number,
  pot: number,
  chips: number
): { action: 'fold' | 'call' | 'raise'; amount: number } {
  const strength = evaluateBotHandStrength(holeCards, communityCards);
  const toCall = currentBet - playerBet;

  // Random factor to make bots less predictable
  const random = Math.random();

  if (strength === 'weak') {
    // Fold most of the time, occasionally bluff
    if (toCall === 0) {
      return { action: 'call', amount: 0 }; // Check
    }
    if (random < 0.1) {
      // Bluff raise
      return { action: 'raise', amount: Math.floor(Math.min(currentBet * 2, chips)) };
    }
    if (random < 0.3 && toCall <= chips * 0.1) {
      return { action: 'call', amount: toCall };
    }
    return { action: 'fold', amount: 0 };
  }

  if (strength === 'medium') {
    if (toCall === 0) {
      // Sometimes bet, sometimes check
      if (random < 0.5) {
        return { action: 'raise', amount: Math.floor(Math.min(pot * 0.5, chips)) };
      }
      return { action: 'call', amount: 0 };
    }
    // Call reasonable bets
    if (toCall <= pot * 0.5 || toCall <= chips * 0.3) {
      return { action: 'call', amount: toCall };
    }
    return { action: 'fold', amount: 0 };
  }

  // Strong hand
  if (toCall === 0) {
    // Value bet
    const betSize = Math.floor(Math.min(pot * (0.5 + random * 0.5), chips));
    return { action: 'raise', amount: betSize };
  }

  // Raise strong hands
  if (random < 0.7) {
    const raiseAmount = Math.floor(Math.min(currentBet * 2 + pot * 0.3, chips));
    return { action: 'raise', amount: raiseAmount };
  }

  return { action: 'call', amount: toCall };
}

// Generate bot names
const BOT_NAMES = ['RoboRaise', 'ChipChaser', 'BluffBot', 'PokerPal', 'CardShark'];

export function generateBotPlayer(index: number): {
  uid: string;
  name: string;
  chips: number;
  hand: string[];
  folded: boolean;
  isBot: boolean;
  ready: boolean;
} {
  return {
    uid: 'bot-' + index + '-' + Date.now(),
    name: BOT_NAMES[index % BOT_NAMES.length],
    chips: 1000,
    hand: [],
    folded: false,
    isBot: true,
    ready: true
  };
}
