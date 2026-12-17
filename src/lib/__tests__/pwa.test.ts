import { describe, expect, it } from 'vitest';
import { detectPwaPlatform } from '@/lib/pwa';

describe('detectPwaPlatform', () => {
  it('detecta iPhone Safari sin instalar', () => {
    const iosSafariUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
    expect(detectPwaPlatform(iosSafariUa, false)).toEqual({
      isIos: true,
      isAndroid: false,
      isSafari: true,
      isStandalone: false,
    });
  });

  it('detecta Chrome en iPhone como no-Safari y respeta modo standalone', () => {
    const iosChromeUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.0.0 Mobile/15E148 Safari/604.1';
    expect(detectPwaPlatform(iosChromeUa, true)).toEqual({
      isIos: true,
      isAndroid: false,
      isSafari: false,
      isStandalone: true,
    });
  });

  it('detecta Android Chrome', () => {
    const androidUa =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
    expect(detectPwaPlatform(androidUa, false)).toEqual({
      isIos: false,
      isAndroid: true,
      isSafari: false,
      isStandalone: false,
    });
  });
});
