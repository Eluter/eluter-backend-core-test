/* eslint-disable @typescript-eslint/no-unused-vars */
import { noChecks, WebhookEvent, yourImplementation } from './implementations';
import { generatePayload } from './remote';

// const implementations = [noChecks, yourImplementation];
const implementations = [ yourImplementation ];

describe.each(implementations)('Transaction', (implementation) => {
  describe(`Implementation: ${implementation.name}`, () => {
    describe('Basic spec', () => {
      it('Processes a single event', () => {
        const store = [] as WebhookEvent[];
        const secret = 'secret';
        
        implementation({
          eventStore: store,
          secret,
          ...generatePayload({
            secret: 'secret',
            data: { hello: 'world' },
          }),
        });
        expect(store.length).toBe(1);

        // Extra added by me 
        // to check if the stored event is shaped correctly
        expect(store[0].data).toEqual({hello: 'world'});
        expect(store[0].timestamp).toBeDefined();
        expect(store[0].eventId).toBeDefined();

      });

      it('Processes different events', () => {
        const store = [] as WebhookEvent[];
        const secret = 'secret';
        implementation({
          eventStore: store,
          secret,
          ...generatePayload({
            secret: 'secret',
            data: { hello: 'world' },
          }),
        });
        implementation({
          eventStore: store,
          secret,
          ...generatePayload({
            secret: 'secret',
            data: { hello: 'sekai' },
          }),
        });
        expect(store.length).toBe(2);

        // Extra Added by me
        // to check if the stored events are saved in order
        expect(store[0].data).toEqual({hello: 'world'});
        expect(store[1].data).toEqual({hello: 'sekai'});
      });

      it('Processes similar event at different times', () => {
        const store = [] as WebhookEvent[];
        const secret = 'secret';
        implementation({
          eventStore: store,
          secret,
          ...generatePayload({
            secret: 'secret',
            data: { hello: 'world' },
          }),
        });
        implementation({
          eventStore: store,
          secret,
          ...generatePayload({
            secret: 'secret',
            data: { hello: 'world' },
          }),
        });
        expect(store.length).toBe(2);
      });
    });

    describe('Vulnerabilities', () => {
      it('Unauthorized posting', () => {
        const store = [] as WebhookEvent[];
        const secret = 'not_secret';
        implementation({
          eventStore: store,
          secret,
          ...generatePayload({
            secret: 'secret',
            data: { hello: 'world' },
          }),
        });
        expect(store.length).toBe(0);
      });

      it('Event Replay', () => {
        const store = [] as WebhookEvent[];
        const secret = 'secret';
        const payload = generatePayload({
          secret: 'secret',
          data: { hello: 'world' },
        });
        implementation({
          eventStore: store,
          secret,
          ...payload,
        });
        implementation({
          eventStore: store,
          secret,
          ...payload,
        });
        expect(store.length).toBe(1);
      });
    });
  });
});
