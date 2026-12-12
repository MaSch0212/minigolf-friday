import { arrayBufferToBase64 } from './buffer.utils';

describe('buffer utils', () => {
  it('arrayBufferToBase64 encodes a buffer', () => {
    expect(arrayBufferToBase64(new Uint8Array([104, 105]).buffer)).toBe('aGk=');
  });

  it('arrayBufferToBase64 passes null through', () => {
    expect(arrayBufferToBase64(null)).toBeNull();
  });
});
