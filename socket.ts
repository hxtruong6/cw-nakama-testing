import {
  Client,
  Socket,
  Session,
  Channel,
  ChannelMessage,
} from "@heroiclabs/nakama-js";

// const url = "nakama.cwgame.io";
const url: string = "127.0.0.1:7350";

async function testSocketConnection(): Promise<void> {
  // Initialize Nakama client
  const useSSL: boolean = true; // Set to true if your server uses SSL
  const client = new Client("defaultkey", url, "443", useSSL, 10000); // Host, port (as string), and timeout

  try {
    // Authenticate using device ID (simplest auth method)
    const deviceId: string = "unique-device-id-123"; // Replace with a unique ID
    const session: Session = await client.authenticateDevice(deviceId);
    console.log("Authenticated successfully:", session.user_id);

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
    console.error("Error:", error);
  }
}

// Run the test
testSocketConnection();
