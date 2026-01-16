import crypto from 'crypto';

export type WebhookPayload = {
  eventId: string;
  timestamp: number;
  data: {
    hello: string;
  };
};

export type WebhookEvent = WebhookPayload & {
  hash?: string;
};

export type WebhookInterface = {
  eventStore: WebhookEvent[];
  payload: WebhookPayload;
  rawPayload: string;
  signature: string;
  secret: string;
};

export function noChecks(args: WebhookInterface) {
  args.eventStore.push(args.payload);
}

//TODO: Improve error handling
//TODO: Check if worth it to add timestamp use to discard potential old replayed events
export function yourImplementation(args: WebhookInterface) {
  // This is being declared here since im not sure about the test scope, in real world scenario should be in some separated class to avoid coupling
  const getSignature = (payload: string, secret: string) => crypto.createHmac('sha256', secret).update(payload).digest('hex');

  if (args.signature !== getSignature(args.rawPayload, args.secret)) return;

  // O(n), Again, for test scope purposes is being done this way, in real world scenario should be using a separated cache-dedicated Set (or even a service like redis) to ensure O(1) on lookups
  if(args.eventStore.find((event) => event.eventId === args.payload.eventId)) return;

  args.eventStore.push(args.payload);
}