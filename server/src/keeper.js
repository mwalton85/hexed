/* Keeps the one pair of keys that every nudge is signed with. It makes them itself, the first time anyone asks, so there is nothing to set up. */
import { DurableObject } from 'cloudflare:workers';
import { newKeys } from './push.js';

export class Keeper extends DurableObject {
  async fetch() {
    const keys = await this.ctx.blockConcurrencyWhile(async () => {
      let k = await this.ctx.storage.get('keys');
      if (!k) { k = await newKeys(); await this.ctx.storage.put('keys', k); }
      return k;
    });
    return Response.json(keys);
  }
}
