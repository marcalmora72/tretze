'use strict';

// Afegeix un servidor TURN aquí si cal donar cobertura a xarxes mòbils restrictives.
const TRETZE_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  // { urls: 'turns:turn.exemple.cat:443?transport=tcp', username: '…', credential: '…' }
];

function createPeer(id) {
  const options = {
    config: { iceServers: TRETZE_ICE_SERVERS, sdpSemantics: 'unified-plan' }
  };
  return id ? new Peer(id, options) : new Peer(options);
}
