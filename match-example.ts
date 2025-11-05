/**
 * Example usage of the Nakama match class
 * This demonstrates the flow for creating and joining arena matches
 */

import nakama from "./match";

async function exampleUsage() {
  try {
    // Step 1: Authenticate with custom credentials
    const customId = "d6a0bfdc-0cb4-47c0-8cfa-d2e46efa10e3";
    const username = "lili_44";
    const password = "pass123";

    await nakama.authenticate(customId, username, password);
    console.log("✓ Authentication successful");

    // Example 1: Create and join as Player1
    console.log("\n--- Creating and joining match as Player1 ---");
    const matchId = await nakama.createAndJoinArenaMatch({
      arena_id: "0199edf7-418c-7bbe-8fe0-45ec294a9292",
      name: `[${new Date().toISOString()}] Battle`,
      bet_amount: 10,
      waiting_time_seconds: 300,
      description: "A challenging match for skilled players - circuit",
    });
    console.log("✓ Match created and joined:", matchId);

    // Example 2: Join existing match as Player2
    // Uncomment to test:
    /*
    console.log("\n--- Joining existing match as Player2 ---");
    const matchId2 = await nakama.joinArenaMatch({
      arenaMatchId: "existing-match-id-here"
    });
    console.log("✓ Match joined:", matchId2);
    */

    // Example 3: Join as Audience
    // Uncomment to test:
    /*
    console.log("\n--- Joining match as Audience ---");
    const matchId3 = await nakama.joinArenaMatch({
      arenaMatchId: "existing-match-id-here"
    });
    console.log("✓ Joined as audience:", matchId3);
    */

    // Example 4: Join with Bet
    // Uncomment to test:
    /*
    console.log("\n--- Joining match with Bet ---");
    const matchId4 = await nakama.joinArenaMatch({
      arenaMatchId: "existing-match-id-here",
      betAmount: 100,
      betTargetUserId: "target-user-id-here"
    });
    console.log("✓ Joined with bet:", matchId4);
    */

    // Example 5: Send match state/data
    console.log("\n--- Sending match state ---");
    await nakama.sendMatchState(4, { position: 5 });
    console.log("✓ Match state sent");

    // Example 6: Leave match
    // Uncomment when ready:
    /*
    console.log("\n--- Leaving match ---");
    await nakama.leaveMatch();
    console.log("✓ Left match");
    */
  } catch (error) {
    console.error("Error in example:", error);
  }
}

// Run the example
exampleUsage();
