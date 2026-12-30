import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  sign,
  type KeyObject,
} from 'node:crypto';

type Cbor = number | string | Buffer | ReadonlyMap<number | string, Cbor>;

/** The part of CBOR a passkey's registration is written in. */
function cbor(value: Cbor): Buffer {
  const head = (major: number, length: number): Buffer =>
    length < 24
      ? Buffer.from([(major << 5) | length])
      : length < 256
        ? Buffer.from([(major << 5) | 24, length])
        : Buffer.from([(major << 5) | 25, length >> 8, length & 0xff]);
  if (typeof value === 'number')
    return value >= 0 ? head(0, value) : head(1, -1 - value);
  if (typeof value === 'string')
    return Buffer.concat([
      head(3, Buffer.byteLength(value)),
      Buffer.from(value),
    ]);
  if (Buffer.isBuffer(value))
    return Buffer.concat([head(2, value.length), value]);
  return Buffer.concat([
    head(5, value.size),
    ...[...value].flatMap(([key, item]) => [cbor(key), cbor(item)]),
  ]);
}

const sha256 = (data: string | Buffer): Buffer =>
  createHash('sha256').update(data).digest();

const PRESENT_AND_VERIFIED = 0x01 | 0x04;
const SYNCED = 0x08 | 0x10;
const HAS_CREDENTIAL = 0x40;

/** One passkey made and used without a browser: it answers the options of the server as `navigator.credentials` does. */
export class SoftwareAuthenticator {
  private readonly id: Buffer;
  private readonly privateKey: KeyObject;
  private readonly publicKey: KeyObject;
  private counter = 0;

  public constructor(
    private readonly origin: string,
    credentialIdLength = 32,
  ) {
    this.id = randomBytes(credentialIdLength);
    const keys = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    this.privateKey = keys.privateKey;
    this.publicKey = keys.publicKey;
  }

  public register(options: {
    readonly challenge: string;
    readonly rp: { readonly id?: string };
  }) {
    const { x = '', y = '' } = this.publicKey.export({ format: 'jwk' });
    const key = cbor(
      new Map<number, Cbor>([
        [1, 2],
        [3, -7],
        [-1, 1],
        [-2, Buffer.from(x, 'base64url')],
        [-3, Buffer.from(y, 'base64url')],
      ]),
    );
    const length = Buffer.alloc(2);
    length.writeUInt16BE(this.id.length);
    const authData = Buffer.concat([
      this.data(options.rp.id ?? '', HAS_CREDENTIAL),
      Buffer.alloc(16),
      length,
      this.id,
      key,
    ]);
    return this.answer({
      clientDataJSON: this.clientData('webauthn.create', options.challenge),
      attestationObject: cbor(
        new Map<string, Cbor>([
          ['fmt', 'none'],
          ['attStmt', new Map()],
          ['authData', authData],
        ]),
      ).toString('base64url'),
      transports: ['internal'],
    });
  }

  public authenticate(options: {
    readonly challenge: string;
    readonly rpId?: string;
  }) {
    this.counter += 1;
    const clientDataJSON = this.clientData('webauthn.get', options.challenge);
    const authenticatorData = this.data(options.rpId ?? '', 0);
    return this.answer({
      clientDataJSON,
      authenticatorData: authenticatorData.toString('base64url'),
      signature: sign(
        'sha256',
        Buffer.concat([
          authenticatorData,
          sha256(Buffer.from(clientDataJSON, 'base64url')),
        ]),
        this.privateKey,
      ).toString('base64url'),
    });
  }

  private data(rpId: string, flags: number): Buffer {
    const rest = Buffer.alloc(5);
    rest.writeUInt8(PRESENT_AND_VERIFIED | SYNCED | flags);
    rest.writeUInt32BE(this.counter, 1);
    return Buffer.concat([sha256(rpId), rest]);
  }

  private clientData(type: string, challenge: string): string {
    return Buffer.from(
      JSON.stringify({ type, challenge, origin: this.origin }),
    ).toString('base64url');
  }

  private answer<TResponse>(response: TResponse) {
    const id = this.id.toString('base64url');
    return {
      id,
      rawId: id,
      type: 'public-key',
      clientExtensionResults: {},
      response,
    };
  }
}
