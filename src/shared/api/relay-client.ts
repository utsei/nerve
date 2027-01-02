export type CommandType = "expression" | "motion" | "pose" | "animation" | "look_at" | "speak";

export interface RelayCommand {
  type: CommandType;
  payload: Record<string, unknown>;
}

export class RelayClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async sendCommand(command: RelayCommand): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}/api/v1/commands`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(command),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Relay command failed (${response.status}): ${detail}`);
    }

    return response.json();
  }

  async memory(request: { action: "search"; query: string } |
    { action: "remember"; key: string; value: string } |
    { action: "forget"; key: string }): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}/api/v1/memory`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Memory request failed (${response.status}): ${detail}`);
    }

    return response.json();
  }

  async getStatus(): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}/api/v1/status`);
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Relay status failed (${response.status}): ${detail}`);
    }

    return response.json();
  }
}
