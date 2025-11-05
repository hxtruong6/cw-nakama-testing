import {
  Client,
  Socket,
  Session,
  Channel,
  ChannelMessage,
} from "@heroiclabs/nakama-js";
import { handleError } from "./utils";

// For production: const host = "nakama.cwgame.io";
const host: string = "127.0.0.1";
const port: string = "7350"; // Use "7351" for HTTPS/SSL
const useSSL: boolean = false; // Set to true if your server uses SSL (port should be "7351" for local)

async function testSocketConnection(): Promise<void> {
  // Initialize Nakama client
  // Client(serverKey, host, port, useSSL, timeout)
  const client = new Client("defaultkey", host, port, useSSL, 10000);

  try {
    // Authenticate using custom authentication
    const customId: string = "d6a0bfdc-0cb4-47c0-8cfa-d2e46efa10e3";
    const username: string = "lili_44";
    const vars: Record<string, string> = {
      event: "login",
      username: "lili_44",
      password: "pass123",
    };

    // DOC: Just login, don't create account if it doesn't exist
    const session: Session = await client.authenticateCustom(
      customId,
      false, // create: true to create account if it doesn't exist
      username,
      vars
    );
    console.log("Authenticated successfully:", session.user_id);
    console.log("Username:", username);

    // Create a real-time socket
    const socket: Socket = client.createSocket(useSSL);

    // Connect to the socket (createStatus: false means don't create status on connect)
    await socket.connect(session, false);
    console.log("Socket connected successfully!");
    console.log("Socket is now active and ready for real-time communication.");

    socket.ondisconnect = (evt: Event): void => {
      console.log("Socket disconnected.", evt);
    };

    socket.onerror = (evt: Event): void => {
      console.error("Socket error:", evt);
    };

    // Test sending a simple message (e.g., join a chat channel)
    const channel: Channel = await socket.joinChat("room:test", 1, true, false); // Room channel, public
    console.log("Joined chat channel:", channel.id);

    // Send a test message
    await socket.writeChatMessage(channel.id, { message: "Hello, Nakama!" });
    console.log("Test message sent to channel.");

    // Listen for incoming messages
    socket.onchannelmessage = (message: ChannelMessage): void => {
      console.log("Received message:", message.content);
    };
  } catch (error) {
    await handleError(error);
  }
}

// Run the test
testSocketConnection();
