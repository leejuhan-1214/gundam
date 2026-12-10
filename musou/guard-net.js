import {Net as PilotNet, RemoteInput as PilotInput} from 'dwg-original/src/net/net.js?native';
export * from 'dwg-original/src/net/net.js?native';

export const GUARD_HELD = 32;
export class Net extends PilotNet {
  static heldBits(input, act) {
    return super.heldBits(input, act) | (input.key('guard') ? GUARD_HELD : 0);
  }
}

export class RemoteInput extends PilotInput {
  key(action) {
    return action === 'guard' ? !!(this.held & GUARD_HELD) : super.key(action);
  }
}
