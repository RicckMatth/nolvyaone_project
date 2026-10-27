/* Passwords and keys never leave the browser. Versioned authenticated backup format. */
(function (root) {
  'use strict';
  const iterations = 600000;
  const enc = new TextEncoder();
  const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function key(password, salt, usage) {
    const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations, hash: 'SHA-256'}, material, {name: 'AES-GCM', length: 256}, false, [usage]);
  }
  const aad = enc.encode('NOLVYA-ONE-BACKUP:1');
  const api = {
    async encrypt(state, password) {
      if (typeof password !== 'string' || password.length < 12) throw Error('Use uma senha de pelo menos 12 caracteres.');
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const ciphertext = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: aad}, await key(password, salt, 'encrypt'), enc.encode(JSON.stringify(state)));
      return {format: 'nolvya-encrypted-backup', version: 1, algorithm: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iterations, salt: b64(salt), iv: b64(iv), ciphertext: b64(new Uint8Array(ciphertext))};
    },
    async decrypt(envelope, password) {
      if (envelope?.format !== 'nolvya-encrypted-backup' || envelope.version !== 1 || envelope.algorithm !== 'AES-256-GCM' || envelope.kdf !== 'PBKDF2-SHA256' || envelope.iterations !== iterations || typeof envelope.ciphertext !== 'string' || envelope.ciphertext.length > 16 * 1024 * 1024) throw Error('Formato de backup inválido.');
      try {
        const salt = un64(envelope.salt), iv = un64(envelope.iv);
        if (salt.length !== 16 || iv.length !== 12) throw Error();
        const clear = await crypto.subtle.decrypt({name: 'AES-GCM', iv, additionalData: aad}, await key(password, salt, 'decrypt'), un64(envelope.ciphertext));
        return JSON.parse(new TextDecoder().decode(clear));
      } catch { throw Error('Senha incorreta ou backup danificado.'); }
    }
  };
  root.OneCrypto = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
