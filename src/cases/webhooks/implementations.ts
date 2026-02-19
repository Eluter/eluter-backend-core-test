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

export function yourImplementation(args: WebhookInterface) {
  const rawPayload = JSON.stringify(args.payload);

  const expectedSignature = crypto
    .createHmac('sha256', args.secret)
    .update(rawPayload)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const receivedBuffer = Buffer.from(args.signature, 'hex');

  if (expectedBuffer.length !== receivedBuffer.length) return;

  if (!crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) return;

  for (const arg of args.eventStore) {
    if (arg.timestamp !== args.payload.timestamp) continue;
    if (JSON.stringify(arg) === rawPayload) return;
  }

  args.eventStore.push(args.payload);
}
