import { describe, expect, it } from 'vitest';
import { appareilApple } from './apple';

const ua = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  // iPadOS 13 et après se présente comme un Mac.
  ipadBureau: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  linux: 'Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0',
};

describe('appareilApple', () => {
  it('reconnaît iPhone, iPad et Mac', () => {
    expect(appareilApple({ userAgent: ua.iphone })).toBe(true);
    expect(appareilApple({ userAgent: ua.ipad })).toBe(true);
    expect(appareilApple({ userAgent: ua.ipadBureau })).toBe(true);
    expect(appareilApple({ userAgent: ua.mac })).toBe(true);
  });

  it('ne reconnaît ni Android, ni Windows, ni Linux', () => {
    expect(appareilApple({ userAgent: ua.android })).toBe(false);
    expect(appareilApple({ userAgent: ua.windows })).toBe(false);
    expect(appareilApple({ userAgent: ua.linux })).toBe(false);
  });

  it('se tait sans navigateur', () => {
    expect(appareilApple(null)).toBe(false);
  });
});

it('ne se fie pas à `platform`, que les outils de test laissent à celui de l’hôte', () => {
  expect(appareilApple({ userAgent: ua.android, platform: 'MacIntel' } as never)).toBe(false);
});
