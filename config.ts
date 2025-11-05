/**
 * Shared configuration for Nakama client
 * Update these values according to your setup
 */

export const config = {
  // Nakama server configuration
  host: "127.0.0.1",
  port: "7350",
  useSSL: false,
  serverKey: "defaultkey",

  // Player 1 credentials (for creating matches)
  player1: {
    customId: "d6a0bfdc-0cb4-47c0-8cfa-d2e46efa10e3",
    username: "lili_44",
    password: "pass123",
  },

  // Player 2 credentials (for joining matches)
  // Update these with Player 2's credentials
  player2: {
    customId: "9de04775-a6a1-46e1-a1e5-347183c92272e", // Replace with Player 2's custom ID
    username: "kai_518", // Replace with Player 2's username
    password: "pass123", // Replace with Player 2's password
  },

  // Arena configuration
  arena: {
    arena_id: "0199edf7-418c-7bbe-8fe0-45ec294a9292",
    defaultBetAmount: 10,
    defaultWaitingTimeSeconds: 300,
    defaultDescription: `A challenging match for skilled players - ${new Date().toISOString()}`,
  },
};
