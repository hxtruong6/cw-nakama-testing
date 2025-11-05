import {
  Client,
  Socket,
  Session,
  MatchData,
  MatchPresenceEvent,
} from "@heroiclabs/nakama-js";
import { handleError } from "./utils";

interface CreateArenaMatchOptions {
  arena_id: string; // Arena ID
  name: string; // Match name
  bet_amount?: number; // Bet amount (optional)
  waiting_time_seconds?: number; // Waiting time in seconds (optional)
  description?: string; // Match description (optional)
}

interface ArenaMatchOptions {
  //   "arena_match_id": "{{arenaMatchId1}}", // id phòng thi đấu
  //   "bet_amount": 5, // optional - dành cho user thứ 3 muốn đặt cược cho user 1 hoặc user2
  //   "bet_target_user_id": "{{arenaPlayer1}}" //optional - dành cho user thứ 3 muốn đặt cược cho user 1 hoặc user2
  arena_match_id: string;
  bet_amount?: number;
  bet_target_user_id?: string;
}

interface CreateAndJoinArenaMatchResponse {
  id: string;
  arena_id: string;
  name: string;
  description: string;
  waiting_time_seconds: number;
  status: string;
  player1_user_id: string;
  nakama_match_id: string;
}

type RPCResponse<T> = {
  data: T;
  status: { code: number; message: string; is_success: boolean };
  error: string | null;
  metadata: Record<string, any> | null;
};

class Nakama {
  private client: Client | null = null;
  private session: Session | null = null;
  private socket: Socket | null = null;
  private matchID: string | null = null;
  private useSSL: boolean = false;

  constructor() {}

  /**
   * Authenticate using custom authentication
   * @param customId - Custom user ID
   * @param username - Username
   * @param password - Password
   */
  async authenticate(
    customId: string,
    username: string,
    password: string
  ): Promise<void> {
    const host = "127.0.0.1";
    const port = "7350";
    this.useSSL = false;

    this.client = new Client("defaultkey", host, port, this.useSSL, 10000);

    const vars: Record<string, string> = {
      event: "login",
      username: username,
      password: password,
    };

    // Authenticate with custom auth (don't create account if it doesn't exist)
    this.session = await this.client.authenticateCustom(
      customId,
      false, // create: false - just login, don't create account
      username,
      vars
    );

    console.log("Authenticated successfully:", this.session.user_id);
    if (typeof localStorage !== "undefined" && this.session.user_id) {
      localStorage.setItem("user_id", this.session.user_id);
    }

    // Create and connect socket
    const trace = false; // verbose logging
    this.socket = this.client.createSocket(this.useSSL, trace);
    await this.socket.connect(this.session, false);
    console.log("Socket connected successfully!");

    // Setup socket event handlers
    this.setupSocketHandlers();
  }

  /**
   * Setup socket event handlers for matches
   */
  private setupSocketHandlers(): void {
    if (!this.socket) return;

    // Handle match data (state updates from server)
    this.socket.onmatchdata = (matchData: MatchData) => {
      // convert data from (property) MatchData.data: Uint8Array<ArrayBufferLike> to string
      const data = new TextDecoder().decode(matchData.data);

      console.log("Match data received:", {
        matchId: matchData.match_id,
        opCode: matchData.op_code,
        data: data,
        sender: matchData.presence?.user_id,
      });
      // Handle match state updates here
    };

    // Handle match presence events (players joining/leaving)
    this.socket.onmatchpresence = (presence: MatchPresenceEvent) => {
      console.log("Match presence event:", {
        matchId: presence.match_id,
        joins: presence.joins,
        leaves: presence.leaves,
      });
      // Handle players joining/leaving here
    };

    this.socket.ondisconnect = (evt: Event) => {
      console.log("Socket disconnected:", evt);
    };

    this.socket.onerror = (evt: Event) => {
      console.error("Socket error:", evt);
    };
  }

  /**
   * Create and join an arena match (Player1)
   * Calls create_and_join_arena_match RPC on server
   * @param options - Options for creating the match (arena_id, name, bet_amount, etc.)
   * @returns The Nakama match ID (for joining via socket)
   */
  async createAndJoinArenaMatch(
    options: CreateArenaMatchOptions
  ): Promise<{ nakamaMatchId: string; arenaMatchId: string }> {
    if (!this.client || !this.session || !this.socket) {
      throw new Error("Not authenticated. Call authenticate() first.");
    }

    try {
      // Call RPC to create and join arena match
      // RPC ID uses snake_case, not CamelCase
      const rpcId = "create_and_join_arena_match";

      // Build RPC payload from options
      const rpcPayload: any = {
        arena_id: options.arena_id,
        name: options.name,
      };

      // Add optional fields if provided
      if (options.bet_amount !== undefined) {
        rpcPayload.bet_amount = options.bet_amount;
      }
      if (options.waiting_time_seconds !== undefined) {
        rpcPayload.waiting_time_seconds = options.waiting_time_seconds;
      }
      if (options.description) {
        rpcPayload.description = options.description;
      }

      console.log("Calling RPC:", rpcId, "with payload:", rpcPayload);
      const response = await this.client.rpc(this.session, rpcId, rpcPayload);

      console.log("CreateAndJoinArenaMatch RPC response:", response);

      // Extract match ID from response
      // Adjust this based on your server's response structure
      const responsePayload =
        response.payload as RPCResponse<CreateAndJoinArenaMatchResponse>;

      if (!responsePayload.data || !responsePayload.data.nakama_match_id) {
        console.error("Response payload:", responsePayload);
        throw new Error(
          "No nakama_match_id returned from server. Check server response structure."
        );
      }

      const matchId = responsePayload.data.nakama_match_id;
      const arenaMatchId = responsePayload.data.id; // This is the arena_match_id for Player 2

      this.matchID = matchId;
      console.log("Match created, joining via socket...");
      console.log("Nakama Match ID:", matchId);
      console.log("Arena Match ID (share with Player 2):", arenaMatchId);

      // Join the match via socket
      // This will trigger MatchJoinAttempt -> MatchJoin on server
      const match = await this.socket.joinMatch(matchId);
      console.log("Match joined successfully via socket!", {
        matchId: match.match_id,
        authoritative: match.authoritative,
        label: match.label,
        size: match.size,
      });

      return { nakamaMatchId: matchId, arenaMatchId };
    } catch (error) {
      console.error("Error creating/joining arena match:");
      await handleError(error);
      throw error;
    }
  }

  /**
   * Join an existing arena match (Player2/Audience/Bet)
   * Calls join_arena_match RPC on server
   * @param options - Options for joining (arenaMatchId/arena_match_id, betAmount/bet_amount, betTargetUserId/bet_target_user_id)
   */
  async joinArenaMatch(options: ArenaMatchOptions): Promise<string> {
    if (!this.client || !this.session || !this.socket) {
      throw new Error("Not authenticated. Call authenticate() first.");
    }

    try {
      // Call RPC to join arena match
      // RPC ID uses snake_case, not CamelCase
      const rpcId = "join_arena_match";
      const rpcPayload: any = {};

      // Support both camelCase and snake_case for flexibility
      const arenaMatchId = options.arena_match_id;
      const betAmount =
        options.bet_amount !== undefined ? options.bet_amount : undefined;
      const betTargetUserId =
        options.bet_target_user_id !== undefined
          ? options.bet_target_user_id
          : undefined;

      if (arenaMatchId) {
        rpcPayload.arena_match_id = arenaMatchId;
      }
      if (betAmount !== undefined) {
        rpcPayload.bet_amount = betAmount;
      }
      if (betTargetUserId) {
        rpcPayload.bet_target_user_id = betTargetUserId;
      }

      console.log("Calling RPC:", rpcId, "with payload:", rpcPayload);

      const response = await this.client.rpc(this.session, rpcId, rpcPayload);

      console.log("JoinArenaMatch RPC response:", response);

      // Extract match ID from response
      // Try RPCResponse structure first, then fallback to direct structure
      const responsePayload = response.payload as any;
      const matchId: string = responsePayload.data.nakama_match_id;

      if (!matchId || typeof matchId !== "string") {
        console.error("Response payload:", responsePayload);
        throw new Error(
          "No match ID returned from server. Check server response structure."
        );
      }

      this.matchID = matchId;
      console.log("Match found, joining via socket...");

      // Join the match via socket
      // This will trigger MatchJoinAttempt -> MatchJoin on server
      const match = await this.socket.joinMatch(matchId);
      console.log("Match joined successfully via socket!", {
        matchId: match.match_id,
        authoritative: match.authoritative,
        label: match.label,
        size: match.size,
      });

      return matchId;
    } catch (error) {
      console.error("Error joining arena match:");
      await handleError(error);
      throw error;
    }
  }

  /**
   * Send match state/data to the server
   * @param opCode - Operation code for the message
   * @param data - Data to send (will be JSON stringified)
   */
  async sendMatchState(opCode: number, data: any): Promise<void> {
    if (!this.socket || !this.matchID) {
      throw new Error("Not in a match. Join a match first.");
    }

    try {
      const matchId = this.matchID; // TypeScript knows it's not null here
      await this.socket.sendMatchState(matchId, opCode, data);
      console.log("Match data sent:", { matchId, opCode, data });
    } catch (error) {
      console.error("Error sending match state:");
      await handleError(error);
      throw error;
    }
  }

  /**
   * Leave the current match
   */
  async leaveMatch(): Promise<void> {
    if (!this.socket || !this.matchID) {
      throw new Error("Not in a match.");
    }

    try {
      const matchId = this.matchID; // TypeScript knows it's not null here
      await this.socket.leaveMatch(matchId);
      console.log("Left match:", matchId);
      this.matchID = null;
    } catch (error) {
      console.error("Error leaving match:");
      await handleError(error);
      throw error;
    }
  }

  /**
   * Get current match ID
   */
  getMatchID(): string | null {
    return this.matchID;
  }
}

export default new Nakama();
