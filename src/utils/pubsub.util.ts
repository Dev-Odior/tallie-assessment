import { EventEmitter2 } from 'eventemitter2';

export const pubsub = new EventEmitter2({
  wildcard: true,
  delimiter: '.',
  maxListeners: 50,
});
