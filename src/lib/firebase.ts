import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, updateDoc, onSnapshot, arrayUnion, arrayRemove, Timestamp, deleteField, query, where, getDocs } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Auth functions
export const signUpWithEmail = async (email: string, password: string, username: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName: username });
    return userCredential.user;
};

export const signInWithEmail = async (email: string, password: string) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
};

export const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
};

export const logOut = async () => {
    await signOut(auth);
};

// Generate a unique 6-character room code (uppercase letters + numbers)
export function generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed ambiguous chars: I,O,0,1
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

// Player type
export interface Player {
    uid: string;
    name: string;
    chips: number;
    hand: string[];
    folded: boolean;
    isBot: boolean;
    ready: boolean;
    currentBet?: number;
    hasActed?: boolean;  // Track if player has acted this betting round
}

// Table type
export interface TableData {
    roomCode: string;
    players: Player[];
    dealerIndex: number;
    turnIndex: number;
    pot: number;
    phase: 'waiting' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
    communityCards: string[];
    deck: string[];
    lastAction: string;
    botsEnabled: boolean;
    createdAt: Timestamp;
    currentBet: number;
    minRaise: number;
    smallBlind: number;
    bigBlind: number;
    winner?: {
        uid: string;
        name: string;
        handDescription: string;
    };
}

// Create a new table with a unique room code
export const createTable = async (botsEnabled: boolean): Promise<{ tableId: string; roomCode: string }> => {
    const tableRef = doc(collection(db, 'tables'));

    // Generate a unique room code — retry if collision
    let roomCode = generateRoomCode();
    let attempts = 0;
    while (attempts < 10) {
        const existing = await findTableByRoomCode(roomCode);
        if (!existing) break;
        roomCode = generateRoomCode();
        attempts++;
    }

    const tableData: TableData = {
        roomCode,
        players: [],
        dealerIndex: 0,
        turnIndex: 0,
        pot: 0,
        phase: 'waiting',
        communityCards: [],
        deck: [],
        lastAction: '',
        botsEnabled,
        createdAt: Timestamp.now(),
        currentBet: 0,
        minRaise: 20,
        smallBlind: 10,
        bigBlind: 20,
    };
    await setDoc(tableRef, tableData);
    return { tableId: tableRef.id, roomCode };
};

// Find a table by its room code — returns { tableId, data } or null
export const findTableByRoomCode = async (roomCode: string): Promise<{ tableId: string; data: TableData } | null> => {
    const tablesRef = collection(db, 'tables');
    const q = query(tablesRef, where('roomCode', '==', roomCode.toUpperCase()));
    const snapshot = await getDocs(q);

    if (snapshot.empty) return null;

    const docSnap = snapshot.docs[0];
    return {
        tableId: docSnap.id,
        data: docSnap.data() as TableData
    };
};

// Join a table
export const joinTable = async (tableId: string, player: Player) => {
    const tableRef = doc(db, 'tables', tableId);
    const tableSnap = await getDoc(tableRef);

    if (!tableSnap.exists()) {
        throw new Error('Table not found');
    }

    const tableData = tableSnap.data() as TableData;

    // Check if player already exists
    const existingPlayerIndex = tableData.players.findIndex(p => p.uid === player.uid);
    if (existingPlayerIndex !== -1) {
        return; // Player already in table
    }

    // Check max players
    if (tableData.players.length >= 6) {
        throw new Error('Table is full');
    }

    await updateDoc(tableRef, {
        players: arrayUnion(player)
    });
};

// Leave a table
export const leaveTable = async (tableId: string, player: Player) => {
    const tableRef = doc(db, 'tables', tableId);
    await updateDoc(tableRef, {
        players: arrayRemove(player)
    });
};

// Update table data
export const updateTable = async (tableId: string, data: Partial<TableData>) => {
    const tableRef = doc(db, 'tables', tableId);
    await updateDoc(tableRef, data);
};

// Subscribe to table updates
export const subscribeToTable = (tableId: string, callback: (data: TableData | null) => void) => {
    const tableRef = doc(db, 'tables', tableId);
    return onSnapshot(tableRef, (snapshot) => {
        if (snapshot.exists()) {
            callback(snapshot.data() as TableData);
        } else {
            callback(null);
        }
    });
};

// Toggle player ready status
export const toggleReady = async (tableId: string, uid: string, ready: boolean) => {
    const tableRef = doc(db, 'tables', tableId);
    const tableSnap = await getDoc(tableRef);

    if (!tableSnap.exists()) return;

    const tableData = tableSnap.data() as TableData;
    const updatedPlayers = tableData.players.map(p =>
        p.uid === uid ? { ...p, ready } : p
    );

    await updateDoc(tableRef, { players: updatedPlayers });
};

// Get current table data (fresh read from Firestore)
export const getTableData = async (tableId: string): Promise<TableData | null> => {
    const tableRef = doc(db, 'tables', tableId);
    const tableSnap = await getDoc(tableRef);
    if (!tableSnap.exists()) return null;
    return tableSnap.data() as TableData;
};

export { Timestamp, deleteField };
