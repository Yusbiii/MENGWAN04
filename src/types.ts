export interface LogEntry {
  id: string;
  time: string;
  text: string;
  source: "device" | "telegram" | "system";
}

export interface SmartHomeState {
  relays: boolean[];
  temperature: number;
  humidity: number;
  variasiMode: number;
  notificationLogs: LogEntry[];
  lastUpdated: string;
}

export interface DirectControlPayload {
  action: "toggle_relay" | "set_sensor" | "set_variasi" | "all";
  value: any;
}

export interface TelegramMessageResponse {
  reply: string;
  actionCode: string;
  state: SmartHomeState;
}
