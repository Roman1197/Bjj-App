import { resolveBaseUrl } from './base-url';

describe('resolveBaseUrl', () => {
  it('derives the dev machine from the address the phone already reached', () => {
    // The whole point: no pasting a LAN IP into app.json to run on a phone.
    expect(resolveBaseUrl({ hostUri: '192.168.1.5:8081' })).toBe('http://192.168.1.5:3000/v1');
  });

  it('uses the API port, not Metro’s', () => {
    expect(resolveBaseUrl({ hostUri: '10.0.0.42:8081', apiPort: 4000 })).toBe(
      'http://10.0.0.42:4000/v1',
    );
  });

  it('lets an explicit URL win, for staging and production', () => {
    expect(resolveBaseUrl({ explicit: 'https://api.bjjdrills.app/v1', hostUri: '192.168.1.5:8081' })).toBe(
      'https://api.bjjdrills.app/v1',
    );
  });

  it('ignores an explicit value that is blank or whitespace', () => {
    // app.json carrying "" should not beat a perfectly good hostUri.
    expect(resolveBaseUrl({ explicit: '', hostUri: '192.168.1.5:8081' })).toBe(
      'http://192.168.1.5:3000/v1',
    );
    expect(resolveBaseUrl({ explicit: '   ', hostUri: '192.168.1.5:8081' })).toBe(
      'http://192.168.1.5:3000/v1',
    );
  });

  it('trims a trailing slash so paths do not double up', () => {
    expect(resolveBaseUrl({ explicit: 'https://api.example.com/v1/' })).toBe(
      'https://api.example.com/v1',
    );
  });

  it('copes with a hostUri that carries a scheme or a path', () => {
    expect(resolveBaseUrl({ hostUri: 'exp://192.168.1.5:8081' })).toBe('http://192.168.1.5:3000/v1');
    expect(resolveBaseUrl({ hostUri: '192.168.1.5:8081/_expo/loading' })).toBe(
      'http://192.168.1.5:3000/v1',
    );
  });

  it('handles a hostname without a port', () => {
    expect(resolveBaseUrl({ hostUri: 'my-macbook.local' })).toBe('http://my-macbook.local:3000/v1');
  });

  it('falls back to localhost when there is no dev server and nothing configured', () => {
    // A simulator on the same machine, where localhost is correct.
    expect(resolveBaseUrl({})).toBe('http://localhost:3000/v1');
    expect(resolveBaseUrl({ hostUri: null, explicit: null })).toBe('http://localhost:3000/v1');
  });
});
