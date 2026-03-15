// Pure JavaScript Bitcoin raw transaction parser
// No Node.js dependencies — runs entirely in the browser

export interface RawParsedTx {
  version: number;
  isSegwit: boolean;
  marker?: number;
  flag?: number;
  inputCount: number;
  inputs: RawParsedInput[];
  outputCount: number;
  outputs: RawParsedOutput[];
  locktime: number;
  segments: ByteSegment[];
}

export interface RawParsedInput {
  prevTxid: string;
  prevIndex: number;
  scriptSigLength: number;
  scriptSig: string;
  sequence: number;
}

export interface RawParsedOutput {
  value: number;
  scriptPubKeyLength: number;
  scriptPubKey: string;
}

export interface ByteSegment {
  start: number; // byte offset in the hex string (each byte = 2 hex chars)
  end: number;
  field: string;
  label: string;
  rawHex: string;
  decoded: string;
  color: string;
}

// Color palette for different field types
const COLORS = {
  version: '#60a5fa',     // blue
  marker: '#a78bfa',      // purple
  flag: '#a78bfa',        // purple
  count: '#34d399',       // green
  prevTxid: '#f97316',    // orange
  prevIndex: '#fb923c',   // light orange
  scriptLen: '#fbbf24',   // yellow
  script: '#fde047',      // light yellow
  sequence: '#f472b6',    // pink
  value: '#22d3ee',       // cyan
  locktime: '#e879f9',    // magenta
  witness: '#c084fc',     // violet
  witnessCount: '#a855f7', // dark violet
};

class HexReader {
  private hex: string;
  private pos: number = 0;

  constructor(hex: string) {
    this.hex = hex.toLowerCase().replace(/\s/g, '');
  }

  get position(): number {
    return this.pos;
  }

  get remaining(): number {
    return (this.hex.length - this.pos) / 2;
  }

  readBytes(n: number): string {
    const slice = this.hex.substring(this.pos, this.pos + n * 2);
    this.pos += n * 2;
    return slice;
  }

  readUint8(): number {
    return parseInt(this.readBytes(1), 16);
  }

  readUint16LE(): number {
    const hex = this.readBytes(2);
    return parseInt(hex.substring(2, 4) + hex.substring(0, 2), 16);
  }

  readUint32LE(): number {
    const hex = this.readBytes(4);
    const bytes = [hex.substring(6, 8), hex.substring(4, 6), hex.substring(2, 4), hex.substring(0, 2)];
    return parseInt(bytes.join(''), 16);
  }

  readUint64LE(): number {
    // JavaScript can't handle full 64-bit integers precisely, but for satoshi values it's fine
    const hex = this.readBytes(8);
    let value = 0;
    for (let i = 7; i >= 0; i--) {
      value = value * 256 + parseInt(hex.substring(i * 2, i * 2 + 2), 16);
    }
    return value;
  }

  readVarInt(): { value: number; byteLength: number } {
    const first = this.readUint8();
    if (first < 0xfd) {
      return { value: first, byteLength: 1 };
    } else if (first === 0xfd) {
      return { value: this.readUint16LE(), byteLength: 3 };
    } else if (first === 0xfe) {
      return { value: this.readUint32LE(), byteLength: 5 };
    } else {
      // 0xff — 8 bytes
      return { value: this.readUint64LE(), byteLength: 9 };
    }
  }

  readReversedHash(): string {
    const hex = this.readBytes(32);
    // Reverse byte order
    const bytes = [];
    for (let i = 62; i >= 0; i -= 2) {
      bytes.push(hex.substring(i, i + 2));
    }
    return bytes.join('');
  }

  peekBytes(n: number): string {
    return this.hex.substring(this.pos, this.pos + n * 2);
  }
}

export function parseRawTransaction(hex: string): RawParsedTx {
  const reader = new HexReader(hex);
  const segments: ByteSegment[] = [];

  // Version (4 bytes)
  let start = reader.position;
  const version = reader.readUint32LE();
  segments.push({
    start: start / 2, end: reader.position / 2,
    field: 'version', label: 'Version',
    rawHex: hex.substring(start, reader.position),
    decoded: `${version}`,
    color: COLORS.version,
  });

  // Check for SegWit marker
  let isSegwit = false;
  let marker: number | undefined;
  let flag: number | undefined;

  start = reader.position;
  const possibleMarker = reader.readUint8();

  if (possibleMarker === 0x00) {
    isSegwit = true;
    marker = possibleMarker;
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'marker', label: 'SegWit Marker',
      rawHex: hex.substring(start, reader.position),
      decoded: '0x00 (SegWit)',
      color: COLORS.marker,
    });

    start = reader.position;
    flag = reader.readUint8();
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'flag', label: 'SegWit Flag',
      rawHex: hex.substring(start, reader.position),
      decoded: `0x${flag.toString(16).padStart(2, '0')}`,
      color: COLORS.flag,
    });
  } else {
    // Not segwit — rewind. The byte we read is actually the start of input count varint.
    // We need to re-read it as part of the varint.
    // Hack: put position back
    (reader as any).pos = start;
  }

  // Input count
  start = reader.position;
  const inputCountVar = reader.readVarInt();
  const inputCount = inputCountVar.value;
  segments.push({
    start: start / 2, end: reader.position / 2,
    field: 'count', label: 'Input Count',
    rawHex: hex.substring(start, reader.position),
    decoded: `${inputCount}`,
    color: COLORS.count,
  });

  // Inputs
  const inputs: RawParsedInput[] = [];
  for (let i = 0; i < inputCount; i++) {
    // Previous TXID (32 bytes, reversed)
    start = reader.position;
    const prevTxid = reader.readReversedHash();
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'prevTxid', label: `Input #${i} — Previous TXID`,
      rawHex: hex.substring(start, reader.position),
      decoded: prevTxid.substring(0, 16) + '...',
      color: COLORS.prevTxid,
    });

    // Previous output index (4 bytes)
    start = reader.position;
    const prevIndex = reader.readUint32LE();
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'prevIndex', label: `Input #${i} — Previous Index`,
      rawHex: hex.substring(start, reader.position),
      decoded: `${prevIndex}`,
      color: COLORS.prevIndex,
    });

    // ScriptSig length (varint)
    start = reader.position;
    const scriptSigLenVar = reader.readVarInt();
    const scriptSigLength = scriptSigLenVar.value;
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'scriptLen', label: `Input #${i} — ScriptSig Length`,
      rawHex: hex.substring(start, reader.position),
      decoded: `${scriptSigLength} bytes`,
      color: COLORS.scriptLen,
    });

    // ScriptSig
    let scriptSig = '';
    if (scriptSigLength > 0) {
      start = reader.position;
      scriptSig = reader.readBytes(scriptSigLength);
      segments.push({
        start: start / 2, end: reader.position / 2,
        field: 'script', label: `Input #${i} — ScriptSig`,
        rawHex: hex.substring(start, reader.position),
        decoded: scriptSig.length > 40 ? scriptSig.substring(0, 40) + '...' : scriptSig,
        color: COLORS.script,
      });
    }

    // Sequence (4 bytes)
    start = reader.position;
    const sequence = reader.readUint32LE();
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'sequence', label: `Input #${i} — Sequence`,
      rawHex: hex.substring(start, reader.position),
      decoded: `0x${sequence.toString(16).toUpperCase().padStart(8, '0')}`,
      color: COLORS.sequence,
    });

    inputs.push({ prevTxid, prevIndex, scriptSigLength, scriptSig, sequence });
  }

  // Output count
  start = reader.position;
  const outputCountVar = reader.readVarInt();
  const outputCount = outputCountVar.value;
  segments.push({
    start: start / 2, end: reader.position / 2,
    field: 'count', label: 'Output Count',
    rawHex: hex.substring(start, reader.position),
    decoded: `${outputCount}`,
    color: COLORS.count,
  });

  // Outputs
  const outputs: RawParsedOutput[] = [];
  for (let i = 0; i < outputCount; i++) {
    // Value (8 bytes)
    start = reader.position;
    const value = reader.readUint64LE();
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'value', label: `Output #${i} — Value`,
      rawHex: hex.substring(start, reader.position),
      decoded: `${value} sats (${(value / 100_000_000).toFixed(8)} BTC)`,
      color: COLORS.value,
    });

    // ScriptPubKey length (varint)
    start = reader.position;
    const scriptPubKeyLenVar = reader.readVarInt();
    const scriptPubKeyLength = scriptPubKeyLenVar.value;
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'scriptLen', label: `Output #${i} — ScriptPubKey Length`,
      rawHex: hex.substring(start, reader.position),
      decoded: `${scriptPubKeyLength} bytes`,
      color: COLORS.scriptLen,
    });

    // ScriptPubKey
    start = reader.position;
    const scriptPubKey = reader.readBytes(scriptPubKeyLength);
    segments.push({
      start: start / 2, end: reader.position / 2,
      field: 'script', label: `Output #${i} — ScriptPubKey`,
      rawHex: hex.substring(start, reader.position),
      decoded: identifyScriptType(scriptPubKey),
      color: COLORS.script,
    });

    outputs.push({ value, scriptPubKeyLength, scriptPubKey });
  }

  // Witness data (if SegWit)
  if (isSegwit) {
    for (let i = 0; i < inputCount; i++) {
      start = reader.position;
      const witnessCountVar = reader.readVarInt();
      const witnessCount = witnessCountVar.value;
      segments.push({
        start: start / 2, end: reader.position / 2,
        field: 'witnessCount', label: `Input #${i} — Witness Item Count`,
        rawHex: hex.substring(start, reader.position),
        decoded: `${witnessCount} items`,
        color: COLORS.witnessCount,
      });

      for (let j = 0; j < witnessCount; j++) {
        start = reader.position;
        const itemLenVar = reader.readVarInt();
        const itemLen = itemLenVar.value;
        const witnessItem = itemLen > 0 ? reader.readBytes(itemLen) : '';

        segments.push({
          start: start / 2, end: reader.position / 2,
          field: 'witness', label: `Input #${i} — Witness #${j}`,
          rawHex: hex.substring(start, reader.position),
          decoded: witnessItem.length > 40 ? `${itemLen} bytes` : (witnessItem || '(empty)'),
          color: COLORS.witness,
        });
      }
    }
  }

  // Locktime (4 bytes)
  start = reader.position;
  const locktime = reader.readUint32LE();
  segments.push({
    start: start / 2, end: reader.position / 2,
    field: 'locktime', label: 'Locktime',
    rawHex: hex.substring(start, reader.position),
    decoded: locktime === 0 ? '0 (no restriction)' :
      locktime < 500_000_000 ? `Block ${locktime}` : `Timestamp ${locktime}`,
    color: COLORS.locktime,
  });

  return {
    version,
    isSegwit,
    marker,
    flag,
    inputCount,
    inputs,
    outputCount,
    outputs,
    locktime,
    segments,
  };
}

function identifyScriptType(scriptHex: string): string {
  if (scriptHex.startsWith('76a914') && scriptHex.endsWith('88ac')) return 'P2PKH';
  if (scriptHex.startsWith('a914') && scriptHex.endsWith('87')) return 'P2SH';
  if (scriptHex.startsWith('0014') && scriptHex.length === 44) return 'P2WPKH (SegWit v0)';
  if (scriptHex.startsWith('0020') && scriptHex.length === 68) return 'P2WSH (SegWit v0)';
  if (scriptHex.startsWith('5120') && scriptHex.length === 68) return 'P2TR (Taproot)';
  if (scriptHex.startsWith('6a')) return 'OP_RETURN';
  return 'Script: ' + (scriptHex.length > 20 ? scriptHex.substring(0, 20) + '...' : scriptHex);
}

// Validate that a hex string could be a raw transaction
export function isValidRawTxHex(hex: string): boolean {
  const cleaned = hex.trim().toLowerCase().replace(/\s/g, '');
  if (!/^[0-9a-f]+$/.test(cleaned)) return false;
  if (cleaned.length < 20) return false; // too short to be any tx
  if (cleaned.length % 2 !== 0) return false; // must be even length

  try {
    parseRawTransaction(cleaned);
    return true;
  } catch {
    return false;
  }
}
