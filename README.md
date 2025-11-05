# Nakama Match Testing

This project contains scripts for testing Nakama arena matches with multiple players.

## Setup

1. Install dependencies:
```bash
pnpm install
```

2. Update `config.ts` with your credentials:
   - Player 1 credentials (already configured)
   - Player 2 credentials (update with real Player 2 credentials)
   - Arena configuration

## Usage

### Player 1 - Create and Join Match

Player 1 creates a new arena match and joins it. This script will output the Arena Match ID that Player 2 needs to join.

```bash
npm run player1
```

The script will:
1. Authenticate as Player 1
2. Create and join an arena match
3. Display the Arena Match ID to share with Player 2
4. Listen for match events

### Player 2 - Join Existing Match

Player 2 joins an existing match created by Player 1. You need the Arena Match ID from Player 1.

**Option 1: Using environment variable (recommended)**
```bash
ARENA_MATCH_ID=019a5335-185e-770e-a342-46ea9623e5d6 npm run player2
```

**Option 2: Update the constant in `player2.ts`**
Edit `player2.ts` and replace `PASTE_ARENA_MATCH_ID_HERE` with the Arena Match ID from Player 1.

The script will:
1. Authenticate as Player 2
2. Join the existing arena match using the Arena Match ID
3. Listen for match events

## Workflow

1. **Start Player 1**: Run `npm run player1` in one terminal
2. **Copy Arena Match ID**: Player 1 will display the Arena Match ID
3. **Start Player 2**: Run Player 2 with the Arena Match ID in another terminal
4. **Both players are now in the match**: They can send match state and receive events

## Files

- `match.ts` - Core Nakama client class with match functionality
- `config.ts` - Shared configuration (credentials, arena settings)
- `player1.ts` - Player 1 script (creates and joins matches)
- `player2.ts` - Player 2 script (joins existing matches)
- `match-example.ts` - Example usage file
- `socket.ts` - Socket connection test file

## Configuration

Edit `config.ts` to update:
- Server host/port
- Player 1 and Player 2 credentials
- Arena configuration (arena_id, bet amounts, etc.)

## Notes

- Make sure your Nakama server is running on `127.0.0.1:7350`
- Player 2 must have valid credentials configured in `config.ts`
- The Arena Match ID is different from the Nakama Match ID:
  - **Arena Match ID**: Used to identify the match in your game logic (use this for Player 2)
  - **Nakama Match ID**: Used internally by Nakama for socket connections

