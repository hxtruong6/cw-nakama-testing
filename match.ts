import {
  Client,
  Socket,
  Session,
  MatchData,
  MatchPresenceEvent,
} from "@heroiclabs/nakama-js";

interface ArenaMatchOptions {
  arenaMatchId?: string; // For joining existing match
  betAmount?: number; // For betting
  betTargetUserId?: string; // For betting
}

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
    const trace = true; // verbose logging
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
      console.log("Match data received:", {
        matchId: matchData.match_id,
        opCode: matchData.op_code,
        data: matchData.data,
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
   * Calls RpcCreateAndJoinArenaMatch on server
   */
  async createAndJoinArenaMatch(): Promise<string> {
    if (!this.client || !this.session || !this.socket) {
      throw new Error("Not authenticated. Call authenticate() first.");
    }

    try {
      // Call RPC to create and join arena match
      const rpcId = "RpcCreateAndJoinArenaMatch";
      const rpcPayload = {};
      const response = await this.client.rpc(this.session, rpcId, rpcPayload);

      console.log("CreateAndJoinArenaMatch RPC response:", response.payload);

      // Extract match ID from response
      // Adjust this based on your server's response structure
      const responsePayload = response.payload as any;
      const matchId =
        responsePayload?.match_id ||
        responsePayload?.matchId ||
        responsePayload?.matchIds?.[0];

      if (!matchId || typeof matchId !== "string") {
        throw new Error("No match ID returned from server");
      }

      this.matchID = matchId;
      console.log("Match created, joining via socket...");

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
      console.error("Error creating/joining arena match:", error);
      throw error;
    }
  }

  /**
   * Join an existing arena match (Player2/Audience/Bet)
   * Calls RpcJoinArenaMatch on server
   * @param options - Options for joining (arenaMatchId, betAmount, betTargetUserId)
   */
  async joinArenaMatch(options: ArenaMatchOptions = {}): Promise<string> {
    if (!this.client || !this.session || !this.socket) {
      throw new Error("Not authenticated. Call authenticate() first.");
    }

    try {
      // Call RPC to join arena match
      const rpcId = "RpcJoinArenaMatch";
      const rpcPayload: any = {};

      if (options.arenaMatchId) {
        rpcPayload.arena_match_id = options.arenaMatchId;
      }
      if (options.betAmount !== undefined) {
        rpcPayload.bet_amount = options.betAmount;
      }
      if (options.betTargetUserId) {
        rpcPayload.bet_target_user_id = options.betTargetUserId;
      }

      const response = await this.client.rpc(this.session, rpcId, rpcPayload);

      console.log("JoinArenaMatch RPC response:", response.payload);

      // Extract match ID from response
      // Adjust this based on your server's response structure
      const responsePayload = response.payload as any;
      const matchId =
        responsePayload?.match_id ||
        responsePayload?.matchId ||
        responsePayload?.matchIds?.[0];

      if (!matchId || typeof matchId !== "string") {
        throw new Error("No match ID returned from server");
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
      console.error("Error joining arena match:", error);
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
      console.error("Error sending match state:", error);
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
      console.error("Error leaving match:", error);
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
