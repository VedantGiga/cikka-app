export interface ActivityEventInput {
  screen: string;
  action: string;
  metadata?: Record<string, any>;
}

/**
 * User movement telemetry disabled.
 */
export function trackUserActivity(_screen: string, _action: string, _metadata?: Record<string, any>) {
  return;
}
