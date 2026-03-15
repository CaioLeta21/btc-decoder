// Bitcoin address decoder — explains what each part of an address means

export interface AddressBreakdown {
  address: string;
  format: string;
  formatDescription: string;
  network: string;
  parts: AddressPart[];
  fullExplanation: string;
}

export interface AddressPart {
  text: string;
  label: string;
  color: string;
  explanation: string;
}

type Locale = 'en' | 'pt';

const t = {
  en: {
    hrpLabel: 'Human-Readable Part (HRP)',
    separator: 'Separator',
    witnessVersion: 'Witness Version',
    pubkeyHash20: 'Public Key Hash (20 bytes)',
    scriptHash32: 'Script Hash (32 bytes)',
    tweakedPubkey: 'Tweaked Public Key (32 bytes)',
    checksum: 'Checksum',
    versionByte: 'Version Byte',
    pubkeyHashRipemd: 'Public Key Hash (RIPEMD-160)',
    scriptHashRipemd: 'Script Hash (RIPEMD-160)',
    mainnet: 'Bitcoin mainnet',
    testnet: 'Bitcoin testnet',

    hrpExplain: (hrp: string, net: string) =>
      `"${hrp}" identifies this as a ${net} address. Every bech32 address starts with this prefix so wallets and nodes know which network it belongs to.`,
    hrpShort: (hrp: string, net: string) =>
      `"${hrp}" identifies this as a ${net} address.`,
    separatorExplain:
      'The "1" character separates the human-readable part from the data. It was chosen because it never appears in the bech32 data encoding alphabet.',
    separatorShort:
      'The "1" character separates the human-readable part from the data.',
    witnessV0Explain:
      '"q" encodes witness version 0. This tells the network which set of rules to use for validating this address. Version 0 = SegWit (P2WPKH/P2WSH). Version 1 = Taproot (P2TR).',
    witnessV1Explain:
      '"p" encodes witness version 1 (Taproot). Taproot was activated in November 2021 and uses Schnorr signatures. It makes complex scripts (like multisig) look identical to simple single-key spends on the blockchain, improving privacy.',
    p2wpkhHashExplain:
      "This is the RIPEMD-160(SHA-256(public_key)) hash — a fingerprint of the recipient's public key. It's 20 bytes encoded in bech32 format. To spend from this address, you need the private key that corresponds to this public key hash.",
    p2wshHashExplain:
      "This is the SHA-256 hash of the witness script. The script defines the spending conditions (like multisig). It's 32 bytes encoded in bech32 format.",
    taprootKeyExplain:
      'This is a 32-byte tweaked public key (x-coordinate only). Unlike older formats that hash the public key, Taproot uses the key directly. The "tweak" allows embedding a script tree that can be revealed only if needed, keeping simple spends private and efficient.',
    bech32ChecksumExplain:
      'A 6-character BCH error-detecting code. Bech32 can detect up to 4 character errors, and if you mistype up to 2 characters, it can tell you exactly which ones are wrong. This is much better than the older Base58Check format.',
    bech32mChecksumExplain:
      'A 6-character bech32m checksum (slightly different from bech32 used in v0 addresses). Bech32m fixes a length-extension weakness found in the original bech32 encoding.',
    base58ChecksumExplain:
      'A 4-byte checksum derived from double-SHA-256 of the version byte + payload. It catches typos but can only detect errors — it cannot correct them (unlike bech32).',
    base58ChecksumShort:
      'A 4-byte Base58Check checksum (double-SHA-256 of version + payload).',

    p2wpkhDesc: 'Pay-to-Witness-Public-Key-Hash (Native SegWit)',
    p2wshDesc: 'Pay-to-Witness-Script-Hash (Native SegWit)',
    bech32Desc: 'Bech32 SegWit address',
    p2trDesc: 'Pay-to-Taproot',
    p2pkhDesc: 'Pay-to-Public-Key-Hash (Legacy)',
    p2shDesc: 'Pay-to-Script-Hash',

    p2wpkhFull:
      'This is a Native SegWit (bech32) address. It was introduced in 2017 with BIP 141. Transactions from/to these addresses are cheaper because witness data is discounted in fee calculations. The lowercase format and bech32 encoding make it less error-prone than older address formats.',
    p2wshFull:
      'This is a Native SegWit script address (bech32). It supports complex spending conditions like multisig, while being cheaper than the older P2SH format.',
    p2trFull:
      'This is a Taproot address (bech32m, BIP 341/342). Taproot is the most advanced Bitcoin address type. Key benefits: (1) Schnorr signatures are smaller and enable signature aggregation, (2) complex scripts are hidden unless used, improving privacy, (3) key-path spending is cheap and indistinguishable from single-sig.',
    p2pkhFull:
      "This is the original Bitcoin address format (P2PKH), used since 2009. While still widely supported, it's the most expensive to spend from. Transactions using P2PKH addresses have larger signature data, resulting in higher fees compared to SegWit or Taproot addresses.",
    p2shFull:
      "This is a P2SH address, commonly used for multisig wallets and wrapped SegWit (P2SH-P2WPKH). The spending conditions are hidden behind a hash until the coins are spent. While newer than P2PKH, it's being replaced by native SegWit (bc1q) and Taproot (bc1p) for most use cases.",

    versionByteP2PKH: (vb: string, net: string) =>
      `"${vb}" is the Base58Check encoding of version byte 0x00 (mainnet P2PKH). This tells wallets this is a legacy pay-to-public-key-hash address on ${net}. It always results in an address starting with "1".`,
    versionByteP2SH: (vb: string) =>
      `"${vb}" is the Base58Check encoding of version byte 0x05 (mainnet P2SH). It results in addresses starting with "3". P2SH was introduced in BIP 16 to allow complex spending conditions.`,
    legacyHashExplain:
      "This is the Base58-encoded RIPEMD-160(SHA-256(public_key)) hash. It's a 20-byte fingerprint of the recipient's public key, encoded in Base58 to be shorter and avoid ambiguous characters (no 0, O, I, l).",
    p2shHashExplain:
      'This is the RIPEMD-160(SHA-256(script)) hash — a fingerprint of the redeem script that defines spending conditions. The actual script is only revealed when spending. This is commonly used for multisig wallets and wrapped SegWit.',
  },
  pt: {
    hrpLabel: 'Parte Legivel (HRP)',
    separator: 'Separador',
    witnessVersion: 'Versao Witness',
    pubkeyHash20: 'Hash da Chave Publica (20 bytes)',
    scriptHash32: 'Hash do Script (32 bytes)',
    tweakedPubkey: 'Chave Publica Ajustada (32 bytes)',
    checksum: 'Checksum',
    versionByte: 'Byte de Versao',
    pubkeyHashRipemd: 'Hash da Chave Publica (RIPEMD-160)',
    scriptHashRipemd: 'Hash do Script (RIPEMD-160)',
    mainnet: 'Bitcoin mainnet',
    testnet: 'Bitcoin testnet',

    hrpExplain: (hrp: string, net: string) =>
      `"${hrp}" identifica este como um endereco ${net}. Todo endereco bech32 comeca com este prefixo para que carteiras e nos saibam a qual rede ele pertence.`,
    hrpShort: (hrp: string, net: string) =>
      `"${hrp}" identifica este como um endereco ${net}.`,
    separatorExplain:
      'O caractere "1" separa a parte legivel dos dados. Foi escolhido porque nunca aparece no alfabeto de codificacao bech32.',
    separatorShort:
      'O caractere "1" separa a parte legivel dos dados.',
    witnessV0Explain:
      '"q" codifica a versao witness 0. Isso diz a rede qual conjunto de regras usar para validar este endereco. Versao 0 = SegWit (P2WPKH/P2WSH). Versao 1 = Taproot (P2TR).',
    witnessV1Explain:
      '"p" codifica a versao witness 1 (Taproot). O Taproot foi ativado em novembro de 2021 e usa assinaturas Schnorr. Ele faz scripts complexos (como multisig) parecerem identicos a gastos simples de chave unica na blockchain, melhorando a privacidade.',
    p2wpkhHashExplain:
      'Este e o hash RIPEMD-160(SHA-256(chave_publica)) — uma impressao digital da chave publica do destinatario. Sao 20 bytes codificados no formato bech32. Para gastar deste endereco, voce precisa da chave privada que corresponde a este hash de chave publica.',
    p2wshHashExplain:
      'Este e o hash SHA-256 do witness script. O script define as condicoes de gasto (como multisig). Sao 32 bytes codificados no formato bech32.',
    taprootKeyExplain:
      'Esta e uma chave publica ajustada de 32 bytes (apenas coordenada x). Diferente dos formatos antigos que fazem hash da chave publica, o Taproot usa a chave diretamente. O "ajuste" permite embutir uma arvore de scripts que so e revelada se necessario, mantendo gastos simples privados e eficientes.',
    bech32ChecksumExplain:
      'Um codigo de deteccao de erros BCH de 6 caracteres. O bech32 pode detectar ate 4 erros de caracteres, e se voce digitar ate 2 caracteres errados, ele consegue dizer exatamente quais estao errados. Isso e muito melhor que o formato Base58Check antigo.',
    bech32mChecksumExplain:
      'Um checksum bech32m de 6 caracteres (ligeiramente diferente do bech32 usado em enderecos v0). O bech32m corrige uma fraqueza de extensao de comprimento encontrada na codificacao bech32 original.',
    base58ChecksumExplain:
      'Um checksum de 4 bytes derivado do double-SHA-256 do byte de versao + payload. Ele detecta erros de digitacao, mas so pode detectar erros — nao pode corrigi-los (diferente do bech32).',
    base58ChecksumShort:
      'Um checksum Base58Check de 4 bytes (double-SHA-256 da versao + payload).',

    p2wpkhDesc: 'Pay-to-Witness-Public-Key-Hash (SegWit Nativo)',
    p2wshDesc: 'Pay-to-Witness-Script-Hash (SegWit Nativo)',
    bech32Desc: 'Endereco SegWit Bech32',
    p2trDesc: 'Pay-to-Taproot',
    p2pkhDesc: 'Pay-to-Public-Key-Hash (Legado)',
    p2shDesc: 'Pay-to-Script-Hash',

    p2wpkhFull:
      'Este e um endereco SegWit nativo (bech32). Foi introduzido em 2017 com a BIP 141. Transacoes de/para estes enderecos sao mais baratas porque os dados de witness tem desconto no calculo de taxas. O formato minusculo e a codificacao bech32 tornam-no menos propenso a erros que formatos antigos.',
    p2wshFull:
      'Este e um endereco SegWit nativo para scripts (bech32). Suporta condicoes complexas de gasto como multisig, sendo mais barato que o formato P2SH antigo.',
    p2trFull:
      'Este e um endereco Taproot (bech32m, BIP 341/342). O Taproot e o tipo de endereco Bitcoin mais avancado. Beneficios: (1) assinaturas Schnorr sao menores e permitem agregacao de assinaturas, (2) scripts complexos ficam ocultos a menos que sejam usados, melhorando a privacidade, (3) gastos por chave sao baratos e indistinguiveis de single-sig.',
    p2pkhFull:
      'Este e o formato original de endereco Bitcoin (P2PKH), usado desde 2009. Ainda amplamente suportado, e o mais caro para gastar. Transacoes usando enderecos P2PKH tem dados de assinatura maiores, resultando em taxas mais altas comparado a SegWit ou Taproot.',
    p2shFull:
      'Este e um endereco P2SH, comumente usado para carteiras multisig e SegWit encapsulado (P2SH-P2WPKH). As condicoes de gasto ficam escondidas atras de um hash ate que as moedas sejam gastas. Mais novo que P2PKH, esta sendo substituido por SegWit nativo (bc1q) e Taproot (bc1p) na maioria dos casos.',

    versionByteP2PKH: (vb: string, net: string) =>
      `"${vb}" e a codificacao Base58Check do byte de versao 0x00 (P2PKH mainnet). Isso diz as carteiras que este e um endereco legacy pay-to-public-key-hash na ${net}. Sempre resulta em um endereco que comeca com "1".`,
    versionByteP2SH: (vb: string) =>
      `"${vb}" e a codificacao Base58Check do byte de versao 0x05 (P2SH mainnet). Resulta em enderecos que comecam com "3". O P2SH foi introduzido na BIP 16 para permitir condicoes complexas de gasto.`,
    legacyHashExplain:
      'Este e o hash RIPEMD-160(SHA-256(chave_publica)) codificado em Base58. E uma impressao digital de 20 bytes da chave publica do destinatario, codificada em Base58 para ser mais curta e evitar caracteres ambiguos (sem 0, O, I, l).',
    p2shHashExplain:
      'Este e o hash RIPEMD-160(SHA-256(script)) — uma impressao digital do redeem script que define as condicoes de gasto. O script real so e revelado no momento do gasto. Comumente usado para carteiras multisig e SegWit encapsulado.',
  },
};

export function decodeAddress(address: string, locale: Locale = 'en'): AddressBreakdown | null {
  if (!address) return null;

  if (address.startsWith('bc1q')) return decodeBech32(address, 'mainnet', locale);
  if (address.startsWith('tb1q')) return decodeBech32(address, 'testnet', locale);
  if (address.startsWith('bc1p')) return decodeBech32m(address, 'mainnet', locale);
  if (address.startsWith('tb1p')) return decodeBech32m(address, 'testnet', locale);
  if (address.startsWith('1')) return decodeLegacy(address, 'P2PKH', 'mainnet', locale);
  if (address.startsWith('m') || address.startsWith('n')) return decodeLegacy(address, 'P2PKH', 'testnet', locale);
  if (address.startsWith('3')) return decodeP2SH(address, 'mainnet', locale);
  if (address.startsWith('2')) return decodeP2SH(address, 'testnet', locale);

  return null;
}

function decodeBech32(address: string, network: string, locale: Locale): AddressBreakdown {
  const l = t[locale];
  const hrp = network === 'mainnet' ? 'bc' : 'tb';
  const separator = '1';
  const witnessVersionChar = 'q';
  const dataAndChecksum = address.slice(hrp.length + 1 + 1);
  const data = dataAndChecksum.slice(0, -6);
  const checksum = dataAndChecksum.slice(-6);
  const net = network === 'mainnet' ? l.mainnet : l.testnet;

  const isP2WPKH = address.length === 42 || address.length === 43;
  const isP2WSH = address.length === 62;
  const format = isP2WPKH ? 'P2WPKH' : isP2WSH ? 'P2WSH' : 'Bech32';

  return {
    address,
    format,
    formatDescription: isP2WPKH ? l.p2wpkhDesc : isP2WSH ? l.p2wshDesc : l.bech32Desc,
    network,
    parts: [
      { text: hrp, label: l.hrpLabel, color: '#60a5fa', explanation: l.hrpExplain(hrp, net) },
      { text: separator, label: l.separator, color: '#a78bfa', explanation: l.separatorExplain },
      { text: witnessVersionChar, label: l.witnessVersion, color: '#34d399', explanation: l.witnessV0Explain },
      {
        text: data,
        label: isP2WPKH ? l.pubkeyHash20 : l.scriptHash32,
        color: '#f7931a',
        explanation: isP2WPKH ? l.p2wpkhHashExplain : l.p2wshHashExplain,
      },
      { text: checksum, label: l.checksum, color: '#f472b6', explanation: l.bech32ChecksumExplain },
    ],
    fullExplanation: isP2WPKH ? l.p2wpkhFull : l.p2wshFull,
  };
}

function decodeBech32m(address: string, network: string, locale: Locale): AddressBreakdown {
  const l = t[locale];
  const hrp = network === 'mainnet' ? 'bc' : 'tb';
  const separator = '1';
  const witnessVersionChar = 'p';
  const dataAndChecksum = address.slice(hrp.length + 1 + 1);
  const data = dataAndChecksum.slice(0, -6);
  const checksum = dataAndChecksum.slice(-6);
  const net = network === 'mainnet' ? l.mainnet : l.testnet;

  return {
    address,
    format: 'P2TR',
    formatDescription: l.p2trDesc,
    network,
    parts: [
      { text: hrp, label: l.hrpLabel, color: '#60a5fa', explanation: l.hrpShort(hrp, net) },
      { text: separator, label: l.separator, color: '#a78bfa', explanation: l.separatorShort },
      { text: witnessVersionChar, label: l.witnessVersion, color: '#34d399', explanation: l.witnessV1Explain },
      { text: data, label: l.tweakedPubkey, color: '#f7931a', explanation: l.taprootKeyExplain },
      { text: checksum, label: l.checksum, color: '#f472b6', explanation: l.bech32mChecksumExplain },
    ],
    fullExplanation: l.p2trFull,
  };
}

function decodeLegacy(address: string, format: string, network: string, locale: Locale): AddressBreakdown {
  const l = t[locale];
  const versionByte = address[0];
  const payload = address.slice(1, -4);
  const checksum = address.slice(-4);
  const net = network === 'mainnet' ? l.mainnet : l.testnet;

  return {
    address,
    format,
    formatDescription: l.p2pkhDesc,
    network,
    parts: [
      { text: versionByte, label: l.versionByte, color: '#60a5fa', explanation: l.versionByteP2PKH(versionByte, net) },
      { text: payload, label: l.pubkeyHashRipemd, color: '#f7931a', explanation: l.legacyHashExplain },
      { text: checksum, label: l.checksum, color: '#f472b6', explanation: l.base58ChecksumExplain },
    ],
    fullExplanation: l.p2pkhFull,
  };
}

function decodeP2SH(address: string, network: string, locale: Locale): AddressBreakdown {
  const l = t[locale];
  const versionByte = address[0];
  const payload = address.slice(1, -4);
  const checksum = address.slice(-4);

  return {
    address,
    format: 'P2SH',
    formatDescription: l.p2shDesc,
    network,
    parts: [
      { text: versionByte, label: l.versionByte, color: '#60a5fa', explanation: l.versionByteP2SH(versionByte) },
      { text: payload, label: l.scriptHashRipemd, color: '#f7931a', explanation: l.p2shHashExplain },
      { text: checksum, label: l.checksum, color: '#f472b6', explanation: l.base58ChecksumShort },
    ],
    fullExplanation: l.p2shFull,
  };
}
