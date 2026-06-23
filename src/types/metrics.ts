// Types for metrics.json and api_health.json (runtime data)

export interface AgentConsumption {
  input_tokens: number;
  output_tokens: number;
  cache_write_tokens: number;
  cache_read_tokens: number;
  cost_usd: number;
}

export interface MetricsData {
  wallets: {
    anthropic_balance_usd: number;
    apify_balance_usd: number;
    last_updated: string;
  };
  pricing: {
    claude_sonnet_4_6: {
      input_per_1m: number;
      output_per_1m: number;
      cache_write_per_1m: number;
      cache_read_per_1m: number;
    };
  };
  agents_consumption: Record<string, AgentConsumption>;
  session_total: {
    cost_usd: number;
    runs: number;
  };
}

export type ServiceStatus = "ONLINE" | "CRITICAL_OFFLINE" | "UNKNOWN";

export interface ServiceHealth {
  status: ServiceStatus;
  last_http_code: number;
  last_checked: string | null;
}

export interface ApiHealthData {
  last_global_check: string;
  services: Record<string, ServiceHealth>;
}

export interface RuntimeData {
  metrics: MetricsData | null;
  health: ApiHealthData | null;
  systemFlags: {
    INTERRUPT_PROTOCOL: boolean;
    global_status: string;
    guto_active: boolean;
    last_interrupt: string | null;
  } | null;
}
