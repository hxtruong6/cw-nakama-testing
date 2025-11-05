/**
 * Player 1 Script - Creates and joins an arena match
 *
 * This script:
 * 1. Authenticates as Player 1
 * 2. Creates and joins an arena match
 * 3. Waits for Player 2 to join
 * 4. Listens for match events
 */

import nakama from "./match";
import { config } from "./config";

async function player1Main() {
  try {
    console.log("=== Player 1 - Creating and Joining Match ===\n");

    // Step 1: Authenticate
    console.log("Step 1: Authenticating as Player 1...");
    await nakama.authenticate(
      config.player1.customId,
      config.player1.username,
      config.player1.password
    );
    console.log("✓ Player 1 authenticated successfully\n");

    // Step 2: Create and join match
    console.log("Step 2: Creating and joining arena match...");
    const matchInfo = await nakama.createAndJoinArenaMatch({
      arena_id: config.arena.arena_id,
      name: `[${new Date().toISOString()}] Battle - Player 1`,
      bet_amount: config.arena.defaultBetAmount,
      waiting_time_seconds: config.arena.defaultWaitingTimeSeconds,
      description: config.arena.defaultDescription,
    });
    console.log(`✓ Match created and joined!\n`);

    // Step 3: Wait for Player 2 and listen for events
    console.log("Step 3: Waiting for Player 2 to join...");
    console.log("\n" + "=".repeat(60));
    console.log("📋 Share this Arena Match ID with Player 2:");
    console.log(`   ${matchInfo.arenaMatchId}`);
    console.log("=".repeat(60));
    console.log("\nOr run Player 2 with:");
    console.log(
      `   ARENA_MATCH_ID=${matchInfo.arenaMatchId} npm run player2\n`
    );
    console.log("Listening for match events...");
    console.log("(Press Ctrl+C to exit)\n");

    // Keep the script running to listen for events
    // In a real application, you'd handle match events here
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
          message: "Hello from Player 1!",
          timestamp: Date.now(),
        });
        console.log("✓ Test message sent");
      } catch (error) {
        console.error("Error sending match state:", error);
      }
    }, 5000);
  } catch (error) {
    console.error("\n❌ Error:", error);
    process.exit(1);
  }
}

// Run Player 1 script
player1Main();
