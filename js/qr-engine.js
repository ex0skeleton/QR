/**
 * Self-contained ISO/IEC 18004 QR Code Matrix Engine (Versions 1-40, EC L/M/Q/H).
 * Supports automatic Numeric, Alphanumeric, and UTF-8 Byte encoding with exact
 * bit-capacity selection and direct boolean matrix output (no canvas scraping).
 */
(function (global) {
  'use strict';

  const MODE_NUMERIC = 1;
  const MODE_ALPHA = 2;
  const MODE_BYTE = 4;

  const EC_MAP = Object.freeze({ L: 1, M: 0, Q: 3, H: 2 });

  const ALPHA_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  const ALPHA_INDEX = new Map([...ALPHA_CHARS].map((ch, idx) => [ch, idx]));

  const ALIGNMENT_PATTERNS = [
    [],
    [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54],
    [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74],
    [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
    [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106], [6, 32, 58, 84, 110], [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118], [6, 26, 50, 74, 98, 122], [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130], [6, 30, 56, 82, 108, 134], [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142], [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158], [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170]
  ];

  // ISO 18004 RS block definitions: 4 rows per version (L, M, Q, H)
  const RS_BLOCK_TABLE = [
    [1,26,19],[1,26,16],[1,26,13],[1,26,9],
    [1,44,34],[1,44,28],[1,44,22],[1,44,16],
    [1,70,55],[1,70,44],[2,35,17],[2,35,13],
    [1,100,80],[2,50,32],[2,50,24],[4,25,9],
    [1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],
    [2,86,68],[4,43,27],[4,43,19],[4,43,15],
    [2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],
    [2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],
    [2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],
    [2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],
    [4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],
    [2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],
    [4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],
    [3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],
    [5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12],
    [5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],
    [1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],
    [5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],
    [3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],
    [3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],
    [4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],
    [2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],
    [4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],
    [6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],
    [8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],
    [10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],
    [8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],
    [3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],
    [7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],
    [5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],
    [13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],
    [17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],
    [17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],
    [13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],
    [12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],
    [6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],
    [17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],
    [4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],
    [20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],
    [19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]
  ];

  // GF(256) lookup tables with primitive polynomial 0x11d
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i = 0; i < 8; i++) EXP_TABLE[i] = 1 << i;
  for (let i = 8; i < 256; i++) {
    EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i++) LOG_TABLE[EXP_TABLE[i]] = i;

  function glog(n) {
    if (n < 1) throw new Error('glog(' + n + ')');
    return LOG_TABLE[n];
  }

  function gexp(n) {
    while (n < 0) n += 255;
    while (n >= 256) n -= 255;
    return EXP_TABLE[n];
  }

  class Polynomial {
    constructor(num, shift) {
      let offset = 0;
      while (offset < num.length && num[offset] === 0) offset++;
      this.num = new Array(num.length - offset + shift);
      for (let i = 0; i < num.length - offset; i++) this.num[i] = num[i + offset];
      for (let i = num.length - offset; i < this.num.length; i++) this.num[i] = 0;
    }
    get(i) { return this.num[i]; }
    getLength() { return this.num.length; }
    multiply(e) {
      const res = new Array(this.getLength() + e.getLength() - 1).fill(0);
      for (let i = 0; i < this.getLength(); i++) {
        for (let j = 0; j < e.getLength(); j++) {
          res[i + j] ^= gexp(glog(this.get(i)) + glog(e.get(j)));
        }
      }
      return new Polynomial(res, 0);
    }
    mod(e) {
      if (this.getLength() - e.getLength() < 0) return this;
      const ratio = glog(this.get(0)) - glog(e.get(0));
      const res = this.num.slice();
      for (let i = 0; i < e.getLength(); i++) res[i] ^= gexp(glog(e.get(i)) + ratio);
      return new Polynomial(res, 0).mod(e);
    }
  }

  function getECPolynomial(ecLength) {
    let poly = new Polynomial([1], 0);
    for (let i = 0; i < ecLength; i++) {
      poly = poly.multiply(new Polynomial([1, gexp(i)], 0));
    }
    return poly;
  }

  class BitBuffer {
    constructor() {
      this.buffer = [];
      this.length = 0;
    }
    get(index) {
      const bufIndex = Math.floor(index / 8);
      return ((this.buffer[bufIndex] >>> (7 - (index % 8))) & 1) === 1;
    }
    put(num, length) {
      for (let i = 0; i < length; i++) {
        this.putBit(((num >>> (length - i - 1)) & 1) === 1);
      }
    }
    putBit(bit) {
      const bufIndex = Math.floor(this.length / 8);
      if (this.buffer.length <= bufIndex) this.buffer.push(0);
      if (bit) this.buffer[bufIndex] |= 0x80 >>> (this.length % 8);
      this.length++;
    }
  }

  const G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
  const G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
  const G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

  function getBCHDigit(data) {
    let digit = 0;
    while (data !== 0) { digit++; data >>>= 1; }
    return digit;
  }

  function getBCHTypeInfo(data) {
    let d = data << 10;
    while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
      d ^= G15 << (getBCHDigit(d) - getBCHDigit(G15));
    }
    return ((data << 10) | d) ^ G15_MASK;
  }

  function getBCHTypeNumber(data) {
    let d = data << 12;
    while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
      d ^= G18 << (getBCHDigit(d) - getBCHDigit(G18));
    }
    return (data << 12) | d;
  }

  function getRSBlocks(typeNumber, ecCode) {
    let offset = 0;
    if (ecCode === EC_MAP.L) offset = 0;
    else if (ecCode === EC_MAP.M) offset = 1;
    else if (ecCode === EC_MAP.Q) offset = 2;
    else if (ecCode === EC_MAP.H) offset = 3;
    const raw = RS_BLOCK_TABLE[4 * (typeNumber - 1) + offset];
    const list = [];
    for (let i = 0; i < raw.length; i += 3) {
      const count = raw[i], totalCount = raw[i + 1], dataCount = raw[i + 2];
      for (let j = 0; j < count; j++) list.push({ totalCount, dataCount });
    }
    return list;
  }

  function getLengthInBits(mode, version) {
    if (version <= 9) return mode === MODE_NUMERIC ? 10 : mode === MODE_ALPHA ? 9 : 8;
    if (version <= 26) return mode === MODE_NUMERIC ? 12 : mode === MODE_ALPHA ? 11 : 16;
    return mode === MODE_NUMERIC ? 14 : mode === MODE_ALPHA ? 13 : 16;
  }

  function detectSegment(text) {
    if (/^[0-9]+$/.test(text)) {
      const bitLen = Math.floor(text.length / 3) * 10 + (text.length % 3 === 2 ? 7 : text.length % 3 === 1 ? 4 : 0);
      return { mode: MODE_NUMERIC, count: text.length, dataBits: bitLen, text };
    }
    if ([...text].every(ch => ALPHA_INDEX.has(ch))) {
      const bitLen = Math.floor(text.length / 2) * 11 + (text.length % 2 === 1 ? 6 : 0);
      return { mode: MODE_ALPHA, count: text.length, dataBits: bitLen, text };
    }
    const bytes = new TextEncoder().encode(text);
    return { mode: MODE_BYTE, count: bytes.length, dataBits: bytes.length * 8, bytes };
  }

  function writeSegment(buffer, seg, version) {
    buffer.put(seg.mode, 4);
    buffer.put(seg.count, getLengthInBits(seg.mode, version));
    if (seg.mode === MODE_NUMERIC) {
      for (let i = 0; i < seg.text.length; i += 3) {
        const chunk = seg.text.slice(i, i + 3);
        const bits = chunk.length === 3 ? 10 : chunk.length === 2 ? 7 : 4;
        buffer.put(parseInt(chunk, 10), bits);
      }
    } else if (seg.mode === MODE_ALPHA) {
      for (let i = 0; i < seg.text.length; i += 2) {
        if (i + 1 < seg.text.length) {
          buffer.put(ALPHA_INDEX.get(seg.text[i]) * 45 + ALPHA_INDEX.get(seg.text[i + 1]), 11);
        } else {
          buffer.put(ALPHA_INDEX.get(seg.text[i]), 6);
        }
      }
    } else {
      for (let i = 0; i < seg.bytes.length; i++) {
        buffer.put(seg.bytes[i], 8);
      }
    }
  }

  function chooseVersion(seg, ecCode) {
    for (let v = 1; v <= 40; v++) {
      const blocks = getRSBlocks(v, ecCode);
      const capacityBits = blocks.reduce((sum, b) => sum + b.dataCount, 0) * 8;
      const neededBits = 4 + getLengthInBits(seg.mode, v) + seg.dataBits;
      if (neededBits <= capacityBits) return { version: v, blocks };
    }
    return null;
  }

  function getMaskFunction(maskPattern) {
    switch (maskPattern) {
      case 0: return (r, c) => (r + c) % 2 === 0;
      case 1: return (r) => r % 2 === 0;
      case 2: return (_, c) => c % 3 === 0;
      case 3: return (r, c) => (r + c) % 3 === 0;
      case 4: return (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (r, c) => (((r * c) % 3) + ((r + c) % 2)) % 2 === 0;
      default: throw new Error('Invalid maskPattern: ' + maskPattern);
    }
  }

  function getLostPoint(modules, count) {
    let lost = 0;
    // Rule 1: Adjacent modules in row/col in same color
    for (let r = 0; r < count; r++) {
      let run = 1;
      let prev = modules[r][0];
      for (let c = 1; c < count; c++) {
        if (modules[r][c] === prev) {
          run++;
        } else {
          if (run >= 5) lost += 3 + (run - 5);
          prev = modules[r][c];
          run = 1;
        }
      }
      if (run >= 5) lost += 3 + (run - 5);
    }
    for (let c = 0; c < count; c++) {
      let run = 1;
      let prev = modules[0][c];
      for (let r = 1; r < count; r++) {
        if (modules[r][c] === prev) {
          run++;
        } else {
          if (run >= 5) lost += 3 + (run - 5);
          prev = modules[r][c];
          run = 1;
        }
      }
      if (run >= 5) lost += 3 + (run - 5);
    }

    // Rule 2: 2x2 blocks of same color
    for (let r = 0; r < count - 1; r++) {
      for (let c = 0; c < count - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r + 1][c] && v === modules[r][c + 1] && v === modules[r + 1][c + 1]) {
          lost += 3;
        }
      }
    }

    // Rule 3: Finder-like 1:1:3:1:1 patterns (with 4 light modules before or after)
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count - 6; c++) {
        if (modules[r][c] && !modules[r][c + 1] && modules[r][c + 2] &&
            modules[r][c + 3] && modules[r][c + 4] && !modules[r][c + 5] && modules[r][c + 6]) {
          const leftLight = c >= 4 && !modules[r][c - 1] && !modules[r][c - 2] && !modules[r][c - 3] && !modules[r][c - 4];
          const rightLight = c + 10 < count && !modules[r][c + 7] && !modules[r][c + 8] && !modules[r][c + 9] && !modules[r][c + 10];
          if (leftLight || rightLight) lost += 40;
        }
      }
    }
    for (let c = 0; c < count; c++) {
      for (let r = 0; r < count - 6; r++) {
        if (modules[r][c] && !modules[r + 1][c] && modules[r + 2][c] &&
            modules[r + 3][c] && modules[r + 4][c] && !modules[r + 5][c] && modules[r + 6][c]) {
          const topLight = r >= 4 && !modules[r - 1][c] && !modules[r - 2][c] && !modules[r - 3][c] && !modules[r - 4][c];
          const botLight = r + 10 < count && !modules[r + 7][c] && !modules[r + 8][c] && !modules[r + 9][c] && !modules[r + 10][c];
          if (topLight || botLight) lost += 40;
        }
      }
    }

    // Rule 4: Dark/light balance
    let dark = 0;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (modules[r][c]) dark++;
      }
    }
    const ratio = Math.abs((100 * dark) / (count * count) - 50) / 5;
    lost += Math.floor(ratio) * 10;
    return lost;
  }

  function createBytes(seg, version, blocks) {
    const buffer = new BitBuffer();
    writeSegment(buffer, seg, version);

    const totalDataCount = blocks.reduce((sum, b) => sum + b.dataCount, 0);
    const totalDataBits = totalDataCount * 8;
    if (buffer.length + 4 <= totalDataBits) buffer.put(0, 4);
    while (buffer.length % 8 !== 0) buffer.putBit(false);
    while (buffer.length < totalDataBits) {
      buffer.put(0xec, 8);
      if (buffer.length >= totalDataBits) break;
      buffer.put(0x11, 8);
    }

    let offset = 0;
    let maxDcCount = 0;
    let maxEcCount = 0;
    const dcData = new Array(blocks.length);
    const ecData = new Array(blocks.length);

    for (let r = 0; r < blocks.length; r++) {
      const dcCount = blocks[r].dataCount;
      const ecCount = blocks[r].totalCount - dcCount;
      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);

      dcData[r] = new Array(dcCount);
      for (let i = 0; i < dcCount; i++) {
        dcData[r][i] = 0xff & buffer.buffer[i + offset];
      }
      offset += dcCount;

      const rsPoly = getECPolynomial(ecCount);
      const rawPoly = new Polynomial(dcData[r], rsPoly.getLength() - 1);
      const modPoly = rawPoly.mod(rsPoly);
      ecData[r] = new Array(rsPoly.getLength() - 1);
      for (let i = 0; i < ecData[r].length; i++) {
        const modIdx = i + modPoly.getLength() - ecData[r].length;
        ecData[r][i] = modIdx >= 0 ? modPoly.get(modIdx) : 0;
      }
    }

    const totalCodeCount = blocks.reduce((sum, b) => sum + b.totalCount, 0);
    const result = new Array(totalCodeCount);
    let index = 0;
    for (let i = 0; i < maxDcCount; i++) {
      for (let r = 0; r < blocks.length; r++) {
        if (i < dcData[r].length) result[index++] = dcData[r][i];
      }
    }
    for (let i = 0; i < maxEcCount; i++) {
      for (let r = 0; r < blocks.length; r++) {
        if (i < ecData[r].length) result[index++] = ecData[r][i];
      }
    }
    return result;
  }

  function buildMatrix(version, ecCode, dataBytes, maskPattern, testOnly) {
    const count = version * 4 + 17;
    const modules = Array.from({ length: count }, () => new Array(count).fill(null));

    function setFinder(row, col) {
      for (let r = -1; r <= 7; r++) {
        if (row + r <= -1 || count <= row + r) continue;
        for (let c = -1; c <= 7; c++) {
          if (col + c <= -1 || count <= col + c) continue;
          const dark =
            (0 <= r && r <= 6 && (c === 0 || c === 6)) ||
            (0 <= c && c <= 6 && (r === 0 || r === 6)) ||
            (2 <= r && r <= 4 && 2 <= c && c <= 4);
          modules[row + r][col + c] = dark;
        }
      }
    }

    setFinder(0, 0);
    setFinder(count - 7, 0);
    setFinder(0, count - 7);

    // Alignment patterns (must be placed before timing patterns so row/col 6 alignments are not skipped)
    const pos = ALIGNMENT_PATTERNS[version - 1];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const row = pos[i], col = pos[j];
        if (modules[row][col] !== null) continue;
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            modules[row + r][col + c] =
              r === -2 || r === 2 || c === -2 || c === 2 || (r === 0 && c === 0);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < count - 8; i++) {
      if (modules[i][6] === null) modules[i][6] = i % 2 === 0;
      if (modules[6][i] === null) modules[6][i] = i % 2 === 0;
    }

    // Format info (reserved first, then written)
    const typeInfoBits = getBCHTypeInfo((ecCode << 3) | maskPattern);
    for (let i = 0; i < 15; i++) {
      const mod = !testOnly && ((typeInfoBits >> i) & 1) === 1;
      if (i < 6) modules[i][8] = mod;
      else if (i < 8) modules[i + 1][8] = mod;
      else modules[count - 15 + i][8] = mod;

      if (i < 8) modules[8][count - i - 1] = mod;
      else if (i < 9) modules[8][15 - i - 1 + 1] = mod;
      else modules[8][15 - i - 1] = mod;
    }
    modules[count - 8][8] = !testOnly;

    // Version info (>= 7)
    if (version >= 7) {
      const verBits = getBCHTypeNumber(version);
      for (let i = 0; i < 18; i++) {
        const mod = !testOnly && ((verBits >> i) & 1) === 1;
        modules[Math.floor(i / 3)][(i % 3) + count - 8 - 3] = mod;
        modules[(i % 3) + count - 8 - 3][Math.floor(i / 3)] = mod;
      }
    }

    // Map data bits
    const maskFn = getMaskFunction(maskPattern);
    let inc = -1;
    let row = count - 1;
    let bitIndex = 7;
    let byteIndex = 0;

    for (let col = count - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      while (true) {
        for (let c = 0; c < 2; c++) {
          if (modules[row][col - c] === null) {
            let dark = false;
            if (byteIndex < dataBytes.length) {
              dark = ((dataBytes[byteIndex] >>> bitIndex) & 1) === 1;
            }
            if (maskFn(row, col - c)) dark = !dark;
            modules[row][col - c] = dark;
            bitIndex--;
            if (bitIndex === -1) {
              byteIndex++;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || count <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }

    return { modules, count };
  }

  /**
   * Generates a QR matrix directly for the given text and requested EC level.
   * Automatically steps down EC level only if payload exceeds the chosen EC capacity
   * (never silently downgrading when it still fits, and never using falsy `||` bugs).
   */
  function generate(text, requestedEC = 'H') {
    if (!text) return null;
    const normEC = String(requestedEC || 'H').toUpperCase();
    const fallbacks = {
      H: ['H', 'Q', 'M', 'L'],
      Q: ['Q', 'M', 'L'],
      M: ['M', 'L'],
      L: ['L']
    }[normEC] || ['H', 'Q', 'M', 'L'];

    const seg = detectSegment(text);
    for (const ec of fallbacks) {
      const ecCode = EC_MAP[ec];
      const fit = chooseVersion(seg, ecCode);
      if (!fit) continue;

      const dataBytes = createBytes(seg, fit.version, fit.blocks);
      let bestMask = 0;
      let minLost = Infinity;
      for (let m = 0; m < 8; m++) {
        const test = buildMatrix(fit.version, ecCode, dataBytes, m, true);
        const lost = getLostPoint(test.modules, test.count);
        if (lost < minLost) {
          minLost = lost;
          bestMask = m;
        }
      }
      const finalMatrix = buildMatrix(fit.version, ecCode, dataBytes, bestMask, false);
      return {
        modules: finalMatrix.modules,
        count: finalMatrix.count,
        version: fit.version,
        ecLevel: ec,
        requestedEC: normEC,
        mode: seg.mode === MODE_NUMERIC ? 'Numeric' : seg.mode === MODE_ALPHA ? 'Alphanumeric' : 'UTF-8',
        byteLength: seg.mode === MODE_BYTE ? seg.count : seg.text.length
      };
    }
    return null;
  }

  global.QREngine = Object.freeze({ generate, EC_MAP });
})(typeof window !== 'undefined' ? window : globalThis);
