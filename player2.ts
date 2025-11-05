/**
 * Player 2 Script - Joins an existing arena match
 *
 * This script:
 * 1. Authenticates as Player 2
 * 2. Joins an existing arena match (by arena_match_id)
 * 3. Listens for match events
 *
 * Usage:
 *   - If you know the arena_match_id, update ARENA_MATCH_ID below
 *   - Or pass it as an environment variable: ARENA_MATCH_ID=xxx npm run player2
 */

import nakama from "./match";
import { config } from "./config";

// Get arena_match_id from environment variable or set it here
// This is the ID returned from Player 1 when creating the match
const ARENA_MATCH_ID =
  process.env.ARENA_MATCH_ID || "019a53aa-2c7d-7e52-9f86-937dd0273e25";

async function player2Main() {
  try {
    console.log("=== Player 2 - Joining Existing Match ===\n");

    if (ARENA_MATCH_ID === "PASTE_ARENA_MATCH_ID_HERE") {
      console.error(
        "❌ Error: Please set ARENA_MATCH_ID environment variable or update it in player2.ts"
      );
      console.log("\nUsage: ARENA_MATCH_ID=xxx ts-node player2.ts\n");
      console.log(
        "Or update the ARENA_MATCH_ID constant in player2.ts with the arena_match_id from Player 1"
      );
      process.exit(1);
    }

    // Step 1: Authenticate
    console.log("Step 1: Authenticating as Player 2...");
    await nakama.authenticate(
      config.player2.customId,
      config.player2.username,
      config.player2.password
    );
    console.log("✓ Player 2 authenticated successfully\n");

    // Step 2: Join existing match
    console.log("Step 2: Joining arena match...");
    console.log(`Arena Match ID: ${ARENA_MATCH_ID}\n`);

    const matchId = await nakama.joinArenaMatch({
      arena_match_id: ARENA_MATCH_ID,
      bet_amount: 5,
      //   bet_target_user_id: "{{arenaPlayer1}}", // Player2 does not need to set bet_target_user_id
    });

    console.log(`✓ Match joined successfully! Nakama Match ID: ${matchId}\n`);

    // Step 3: Listen for match events
    console.log("Step 3: Listening for match events...");
    console.log("(Press Ctrl+C to exit)\n");

    // Keep the script running to listen for events
    process.on("SIGINT", async () => {
      console.log("\n\nExiting...");
      try {
        await nakama.leaveMatch();
        console.log("✓ Left match");
      } catch (error) {
        console.error("Error leaving match:", error);
      }
      process.exit(0);
    });

    // Example: Send a test message after 5 seconds
    setTimeout(async () => {
      try {
        console.log("\nSending test match state...");
        await nakama.sendMatchState(1, {
          message: "Hello from Player 2!",
          timestamp: Date.now(),
        });
        console.log("✓ Test message sent");
      } catch (error) {
        console.error("Error sending match state:", error);
      }
    }, 5000);
  } catch (error) {
    console.error("\n❌ Error:", error);
    if (error instanceof Error) {
      console.error("Error message:", error.message);
    }
    process.exit(1);
  }
}

// Run Player 2 script
player2Main();
