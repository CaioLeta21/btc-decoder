// Mempool.space API response types
export interface MempoolTx {
  txid: string;
  version: number;
  locktime: number;
  vin: MempoolVin[];
  vout: MempoolVout[];
  size: number;
  weight: number;
  fee: number;
  status: {
    confirmed: boolean;
    block_height?: number;
    block_hash?: string;
    block_time?: number;
  };
}

export interface MempoolVin {
  txid: string;
  vout: number;
  prevout: {
    scriptpubkey: string;
    scriptpubkey_asm: string;
    scriptpubkey_type: string;
    scriptpubkey_address?: string;
    value: number;
  } | null;
  scriptsig: string;
  scriptsig_asm: string;
  witness?: string[];
  is_coinbase: boolean;
  sequence: number;
}

export interface MempoolVout {
  scriptpubkey: string;
  scriptpubkey_asm: string;
  scriptpubkey_type: string;
  scriptpubkey_address?: string;
  value: number;
}

// Our decoded transaction model
export interface DecodedTx {
  txid: string;
  version: number;
  locktime: number;
  size: number;
  virtualSize: number;
  weight: number;
  fee: number;
  feeRate: number;
  isSegwit: boolean;
  isRbf: boolean;
  confirmed: boolean;
  blockHeight?: number;
  blockTime?: number;
  totalInputValue: number;
  totalOutputValue: number;
  inputs: DecodedInput[];
  outputs: DecodedOutput[];
  rawHex?: string;
}

export interface DecodedInput {
  index: number;
  prevTxid: string;
  prevIndex: number;
  address?: string;
  value: number;
  scriptType: string;
  sequence: number;
  isCoinbase: boolean;
  hasWitness: boolean;
}

export interface DecodedOutput {
  index: number;
  address?: string;
  value: number;
  scriptType: string;
  isOpReturn: boolean;
  opReturnData?: string;
}

export function formatScriptType(type: string): string {
  const map: Record<string, string> = {
    'v0_p2wpkh': 'P2WPKH',
    'v0_p2wsh': 'P2WSH',
    'v1_p2tr': 'P2TR',
    'p2pkh': 'P2PKH',
    'p2sh': 'P2SH',
    'op_return': 'OP_RETURN',
    'multisig': 'Multisig',
    'nonstandard': 'Non-standard',
  };
  return map[type] || type.toUpperCase();
}

export function parseMempoolTx(tx: MempoolTx): DecodedTx {
  const totalInputValue = tx.vin.reduce((sum, vin) => sum + (vin.prevout?.value || 0), 0);
  const totalOutputValue = tx.vout.reduce((sum, vout) => sum + vout.value, 0);
  const virtualSize = Math.ceil(tx.weight / 4);
  const isSegwit = tx.vin.some(vin => vin.witness && vin.witness.length > 0);
  const isRbf = tx.vin.some(vin => vin.sequence < 0xfffffffe);

  const inputs: DecodedInput[] = tx.vin.map((vin, i) => ({
    index: i,
    prevTxid: vin.txid,
    prevIndex: vin.vout,
    address: vin.prevout?.scriptpubkey_address,
    value: vin.prevout?.value || 0,
    scriptType: formatScriptType(vin.prevout?.scriptpubkey_type || 'unknown'),
    sequence: vin.sequence,
    isCoinbase: vin.is_coinbase,
    hasWitness: !!(vin.witness && vin.witness.length > 0),
  }));

  const outputs: DecodedOutput[] = tx.vout.map((vout, i) => ({
    index: i,
    address: vout.scriptpubkey_address,
    value: vout.value,
    scriptType: formatScriptType(vout.scriptpubkey_type),
    isOpReturn: vout.scriptpubkey_type === 'op_return',
    opReturnData: vout.scriptpubkey_type === 'op_return'
      ? tryDecodeOpReturn(vout.scriptpubkey)
      : undefined,
  }));

  return {
    txid: tx.txid,
    version: tx.version,
    locktime: tx.locktime,
    size: tx.size,
    virtualSize,
    weight: tx.weight,
    fee: tx.fee,
    feeRate: Math.round((tx.fee / virtualSize) * 100) / 100,
    isSegwit,
    isRbf,
    confirmed: tx.status.confirmed,
    blockHeight: tx.status.block_height,
    blockTime: tx.status.block_time,
    totalInputValue,
    totalOutputValue,
    inputs,
    outputs,
  };
}

function tryDecodeOpReturn(scriptpubkey: string): string {
  try {
    // OP_RETURN scripts start with 6a, followed by push data
    const hex = scriptpubkey.slice(4); // skip 6a + push byte
    const bytes = [];
    for (let i = 0; i < hex.length; i += 2) {
      bytes.push(parseInt(hex.substring(i, i + 2), 16));
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
    return /^[\x20-\x7E]+$/.test(text) ? text : hex;
  } catch {
    return scriptpubkey.slice(4);
  }
}
