// Stamps. Shapes, layout and wording are redrawn after real entry stamps, not copies of them. A country without its own uses its continent's; every province of China has a stamp with a sight of its own (Prov).
const Stamps = (() => {
  const byCode = {},
    cont = {};
  Object.values(PLACES).forEach((v) => (byCode[v.slice(3)] = v.slice(0, 2)));
  Object.entries(CONTINENTS).forEach(([c, l]) => l.split(' ').forEach((k) => (cont[k] = c)));
  const INK = { 亚洲: 'as', 欧洲: 'eu', 非洲: 'af', 北美洲: 'na', 南美洲: 'sa', 大洋洲: 'oc' };
  const continent = (n) => cont[byCode[n]] || '',
    ink = (n) => (INK[continent(n)] ? `var(--${INK[continent(n)]})` : 'var(--mute)');
  const X = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // country: [layout, top line, port of entry, options]
  const EU = (l, k) =>
    Object.fromEntries(
      l.split('|').map((r) => {
        const [n, c, p, v] = r.split(',');
        return [n, [k, c, p, v]];
      }),
    );
  const DEF = {
    ...EU(
      '法国,F,PARIS CDG,plane|德国,D,FRANKFURT,plane|意大利,I,ROMA FIUMICINO,plane|西班牙,E,MADRID BARAJAS,plane|葡萄牙,P,LISBOA,ship|瑞典,SE,ARLANDA,plane|波兰,PL,WARSZAWA,train|匈牙利,H,FERIHEGY,plane|冰岛,IS,KEFLAVÍK,plane|芬兰,FI,HELSINKI,ship|希腊,GR,ΑΘΗΝΑ,ship|罗马尼亚,RO,BUCUREŞTI,plane|保加利亚,BG,СОФИЯ,car|克罗地亚,HR,DUBROVNIK,ship|奥地利,A,WIEN,train|比利时,B,BRUXELLES,train|荷兰,NL,SCHIPHOL,plane|丹麦,DK,KØBENHAVN,plane|挪威,N,OSLO,ship|捷克,CZ,PRAHA RUZYNĚ,plane|斯洛伐克,SK,BRATISLAVA,car|斯洛文尼亚,SI,LJUBLJANA,car|爱沙尼亚,EST,TALLINN,ship|拉脱维亚,LV,RĪGA,plane|立陶宛,LT,VILNIUS,car|卢森堡,L,FINDEL,plane|瑞士,CH,ZÜRICH,train|马耳他,M,LUQA,plane|列支敦士登,FL,VADUZ,car',
      'eu',
    ),
    ...EU(
      '阿尔巴尼亚,AL,TIRANA,car|波黑,BIH,SARAJEVO,car|北马其顿,MK,СКОПЈЕ,train|黑山,MNE,PODGORICA,plane|塞尔维亚,SRB,БЕОГРАД,plane|乌克兰,UA,КИЇВ,train|摩尔多瓦,MD,CHIŞINĂU,car|科索沃,RKS,PRISHTINA,car|格鲁吉亚,GE,თბილისი,car|塞浦路斯,CY,ΛΑΡΝΑΚΑ,plane',
      'eu0',
    ),
    中国: ['cn', '中国', '北京'],
    日本: ['sticker', '日本国', '成田', '上陸許可|LANDING PERMISSION|NARITA'],
    韩国: ['sticker', '대한민국', '인천', '입국심사|ENTRY CONFIRMATION|INCHEON'],
    朝鲜: ['oval', '조선', '평양', ''],
    美国: ['us', 'UNITED STATES OF AMERICA', 'NEW YORK'],
    英国: ['uk', 'UNITED KINGDOM', 'HEATHROW'],
    爱尔兰: ['rect', 'ÉIRE · IRELAND', 'DUBLIN', 'fine'],
    加拿大: ['barrel', 'CANADA', 'VANCOUVER', 'leaf'],
    墨西哥: ['open', 'MÉXICO', 'CIUDAD DE MÉXICO', 'plane'],
    澳大利亚: ['barrel', 'AUSTRALIA', 'SYDNEY', ''],
    新西兰: ['rect', 'NEW ZEALAND', 'AUCKLAND', 'side:ENTRY'],
    印度: ['rect', 'भारत · INDIA', 'NEW DELHI', 'stars box side:ARRIVED'],
    巴基斯坦: ['circle', 'PAKISTAN', 'LAHORE'],
    孟加拉国: ['rect', 'বাংলাদেশ', 'DHAKA', 'digits box'],
    尼泊尔: ['rect', 'नेपाल · NEPAL', 'KATHMANDU', 'digits'],
    斯里兰卡: ['rect', 'SRI LANKA', 'COLOMBO', 'round'],
    不丹: ['circle', 'KINGDOM OF BHUTAN', 'PARO'],
    泰国: ['rect', 'ประเทศไทย', 'BANGKOK', 'digits side:ADMITTED'],
    越南: ['rect', 'VIỆT NAM', 'HÀ NỘI', 'box side:395A'],
    马来西亚: ['rect', 'MALAYSIA', 'KUALA LUMPUR', 'digits box rings'],
    印度尼西亚: ['rect', 'INDONESIA', 'SOEKARNO-HATTA', 'digits'],
    菲律宾: ['tri', 'PHILIPPINES', 'MANILA'],
    新加坡: ['hex', 'SINGAPORE', 'CHANGI'],
    柬埔寨: ['rect', 'កម្ពុជា', 'PHNOM PENH', 'box round'],
    老挝: ['rect', 'ສປປ ລາວ', 'VIENTIANE', 'stars'],
    缅甸: ['rect', 'မြန်မာ', 'YANGON', 'box'],
    蒙古: ['rect', 'МОНГОЛ УЛС', 'УЛААНБААТАР', 'digits box'],
    哈萨克斯坦: ['rect', 'ҚАЗАҚСТАН', 'АЛМАТЫ', 'side:101007 box'],
    乌兹别克斯坦: ['rect', 'O‘ZBEKISTON', 'TOSHKENT', 'round box side:S030'],
    吉尔吉斯斯坦: ['rect', 'КЫРГЫЗСТАН', 'БИШКЕК', 'box'],
    阿塞拜疆: ['rect', 'AZƏRBAYCAN', 'BAKI', 'round'],
    亚美尼亚: ['rect', 'ՀԱՅԱՍՏԱՆ', 'ԵՐԵՎԱՆ', 'box train'],
    土耳其: ['rect', 'TÜRKİYE CUMHURİYETİ', 'İSTANBUL', 'ring:TR'],
    以色列: ['hex', 'ישראל · ISRAEL', 'BEN GURION'],
    黎巴嫩: ['rect', 'لبنان · LIBAN', 'BEYROUTH', 'tree box'],
    叙利亚: ['rect', 'سوريا', 'DAMASCUS', 'fine box'],
    约旦: ['rect', 'الأردن', 'AMMAN', 'round box'],
    伊拉克: ['rect', 'العراق', 'BAGHDAD', 'digits'],
    伊朗: ['oval', 'ایران', 'TEHRAN'],
    沙特: ['oval', 'السعودية', 'RIYADH', 'box'],
    阿联酋: ['oval', 'الإمارات', 'DUBAI', 'box'],
    也门: ['oct', 'اليمن', 'SANA‘A', 'box'],
    阿曼: ['circle', 'SULTANATE OF OMAN', 'MUSCAT'],
    科威特: ['rect', 'الكويت', 'KUWAIT', 'fine'],
    卡塔尔: ['circle', 'STATE OF QATAR', 'DOHA'],
    阿富汗: ['rect', 'افغانستان', 'KABUL', ''],
    俄罗斯: ['rect', 'РОССИЯ', 'ШЕРЕМЕТЬЕВО', 'box arrows'],
    白俄罗斯: ['rect', 'РЭСПУБЛІКА БЕЛАРУСЬ', 'МІНСК', 'digits box'],
    埃及: ['oct', 'مصر · EGYPT', 'CAIRO', 'plane'],
    南非: ['circle', 'SOUTH AFRICA', 'CAPE TOWN'],
    尼日利亚: ['rect', 'NIGERIA', 'LAGOS', 'stars'],
    肯尼亚: ['oval', 'REPUBLIC OF KENYA', 'NAIROBI'],
    坦桑尼亚: ['rect', 'TANZANIA', 'ZANZIBAR', 'fine box'],
    乌干达: ['circle', 'UGANDA', 'ENTEBBE'],
    卢旺达: ['circle', 'REPUBLIC OF RWANDA', 'KIGALI'],
    摩洛哥: ['rect', 'المملكة المغربية', 'TANGER', 'side:ENTREE'],
    阿尔及利亚: ['oval', 'الجزائر', 'ALGER', 'stars'],
    突尼斯: ['rect', 'تونس', 'TUNIS', 'round'],
    埃塞俄比亚: ['rect', 'ኢትዮጵያ', 'ADDIS ABABA', 'round box'],
    索马里: ['oval', 'SOOMAALIYA', 'MOGADISHU'],
    苏丹: ['oval', 'السودان', 'KHARTOUM'],
    加纳: ['barrel', 'GHANA', 'ACCRA', ''],
    塞内加尔: ['rect', 'SÉNÉGAL', 'DAKAR', 'stars box'],
    喀麦隆: ['rect', 'CAMEROUN', 'DOUALA', 'box'],
    科特迪瓦: ['rect', 'CÔTE D’IVOIRE', 'ABIDJAN', 'round'],
    津巴布韦: ['rect', 'ZIMBABWE', 'VICTORIA FALLS', 'corners box'],
    莫桑比克: ['circle', 'MOÇAMBIQUE', 'MAPUTO'],
    安哥拉: ['circle', 'ANGOLA', 'LUANDA'],
    '刚果（金）': ['rect', 'RÉP. DÉM. DU CONGO', 'KINSHASA', 'corners box'],
    博茨瓦纳: ['rect', 'BOTSWANA', 'MAUN', 'fine'],
    马达加斯加: ['circle', 'MADAGASIKARA', 'IVATO'],
    古巴: ['rect', 'REPÚBLICA DE CUBA', 'LA HABANA', 'banner digits'],
    危地马拉: ['rect', 'GUATEMALA', 'LA AURORA', 'side:MIGRACION'],
    洪都拉斯: ['rect', 'HONDURAS', 'TEGUCIGALPA', 'fine'],
    尼加拉瓜: ['rect', 'NICARAGUA', 'MANAGUA', 'side:ENTRADA box'],
    哥斯达黎加: ['rect', 'COSTA RICA', 'SAN JOSÉ', 'round'],
    巴拿马: ['circle', 'REPÚBLICA DE PANAMÁ', 'TOCUMEN'],
    萨尔瓦多: ['rect', 'EL SALVADOR', 'COMALAPA', ''],
    牙买加: ['oval', 'JAMAICA', 'KINGSTON'],
    海地: ['oct', 'RÉPUBLIQUE D’HAÏTI', 'PORT-AU-PRINCE'],
    多米尼加: ['oct', 'REP. DOMINICANA', 'PUNTA CANA', 'banner'],
    特立尼达和多巴哥: ['circle', 'TRINIDAD & TOBAGO', 'PIARCO'],
    巴巴多斯: ['rect', 'BARBADOS', 'BRIDGETOWN', 'round'],
    哥伦比亚: ['rect', 'COLOMBIA', 'BOGOTÁ', 'digits box'],
    秘鲁: ['rect', 'PERÚ', 'LIMA', 'side:ADMITIDO spiral'],
    智利: ['rect', 'CHILE', 'SANTIAGO', 'burst'],
    阿根廷: ['rect', 'ARGENTINA', 'EZEIZA', 'sun side:E'],
    巴西: ['rect', 'BRASIL', 'GUARULHOS', 'fine banner'],
    乌拉圭: ['rect', 'URUGUAY', 'MONTEVIDEO', 'round'],
    委内瑞拉: ['rect', 'VENEZUELA', 'MAIQUETÍA', 'digits banner'],
    厄瓜多尔: ['rect', 'ECUADOR', 'QUITO', 'corners'],
    玻利维亚: ['rect', 'BOLIVIA', 'LA PAZ', 'arrows box'],
    巴拉圭: ['rect', 'PARAGUAY', 'ASUNCIÓN', 'box'],
    圭亚那: ['rect', 'GUYANA', 'TIMEHRI', 'round'],
    苏里南: ['rect', 'SURINAME', 'ZANDERIJ', 'arrows'],
    斐济: ['rect', 'FIJI', 'NADI', 'arrows'],
    巴布亚新几内亚: ['rect', 'PAPUA NEW GUINEA', 'PORT MORESBY', 'digits'],
    萨摩亚: ['rect', 'SAMOA', 'FALEOLO', 'box'],
    汤加: ['rect', 'TONGA', 'NUKU‘ALOFA', 'round'],
    瓦努阿图: ['rect', 'VANUATU', 'PORT VILA', 'box fine'],
    所罗门群岛: ['rect', 'SOLOMON ISLANDS', 'HONIARA', 'digits'],
  };
  const GEN = {
    亚洲: ['circle', 'ASIA', '亚洲'],
    欧洲: ['eu0', 'EUR', 'EUROPE', 'train'],
    非洲: ['oval', 'AFRICA', '非洲', 'stars'],
    北美洲: ['oct', 'NORTH AMERICA', '北美洲'],
    南美洲: ['rect', 'SOUTH AMERICA', '南美洲', 'digits round'],
    大洋洲: ['barrel', 'OCEANIA', '大洋洲'],
  };
  const V = {
    plane: 'M0 9 7 9 3 3 6.5 3 13 7.5 31 6.5Q40 7 41 9.5 38 12 31 12L22 12 14 18 10.500 18 14.500 12 5 12Z',
    train: 'M2 2H34Q41 6 41 13H2ZM6 5V9H12V5ZM16 5V9H22V5ZM26 5V9H33V5ZM6 15A2 2 0 1 0 10 15M18 15A2 2 0 1 0 22 15M31 15A2 2 0 1 0 35 15',
    car: 'M1 13V9L8 8 14 3H27L34 8 41 9.500V13H37A4 4 0 0 0 29 13H14A4 4 0 0 0 6 13ZM15 5 12 8H20V5ZM22 5V8H30L26 5ZM7.500 14A2.500 2.500 0 1 0 12.500 14A2.500 2.500 0 1 0 7.500 14M30.500 14A2.500 2.500 0 1 0 35.500 14A2.500 2.500 0 1 0 30.500 14',
    ship: 'M1 11H41L36 18H6ZM9 10V6H31V10ZM14 5V1H18V5ZM22 5V2H26V5Z',
  };
  const MES = 'ENE FEB MAR ABR MAY JUN JUL AGO SET OCT NOV DIC'.split(' '),
    MON = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '),
    POR = 'JAN FEV MAR ABR MAI JUN JUL AGO SET OUT NOV DEZ'.split(' '),
    SPA = new Set(
      '墨西哥 危地马拉 洪都拉斯 萨尔瓦多 尼加拉瓜 哥斯达黎加 巴拿马 古巴 多米尼加 哥伦比亚 委内瑞拉 厄瓜多尔 秘鲁 玻利维亚 巴拉圭 智利 阿根廷 乌拉圭'.split(
        ' ',
      ),
    ),
    SET = new Set(['秘鲁', '阿根廷', '乌拉圭']);
  const WIDE = { cn: 70, circle: 58, oval: 76, hex: 86, oct: 86, tri: 62, us: 58, open: 80, sticker: 88, eu: 110, eu0: 110, post: 84 };
  let uid = 0;
  const t = (x, y, s, v, o = '') => `<text x="${x}" y="${y}" font-size="${s}" ${o}>${X(v)}</text>`;
  // squeeze text that is too long for its box
  const fit = (x, y, s, v, w, o = '') => {
    const l = [...String(v)].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.64), 0) * s;
    return t(x, y, s, v, o + (l > w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ''));
  };
  const arc = (cx, cy, rx, ry, s, v, up) => {
    const id = 'sa' + uid++,
      z = Math.min(1, (Math.PI * rx * 0.8) / ([...v].length * (s * 0.66 + 1)));
    s *= z;
    return `<path id="${id}" d="M${cx - rx} ${cy}A${rx} ${ry} 0 0 ${up ? 1 : 0} ${cx + rx} ${cy}" fill="none" stroke="none"/><text font-size="${s.toFixed(1)}" letter-spacing="${z.toFixed(1)}"><textPath href="#${id}" startOffset="50%">${X(v)}</textPath></text>`;
  };
  const star = (x, y, r) =>
    `<path stroke="none" d="M${Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        q = i % 2 ? r * 0.42 : r;
      return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
    }).join('L')}Z"/>`;
  const veh = (k, x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" stroke="none" fill-rule="evenodd" d="${V[k]}"/>`;
  const L = (d, w = 1.6, o = '') => `<path fill="none" stroke-width="${w}" d="${d}" ${o}/>`,
    R = (x, y, w, h, r = 0, s = 2.4, o = '') =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke-width="${s}" ${o}/>`;
  const digits = (x0, x1, y0, y1, n) => {
    const s = (String(((n.charCodeAt(0) * 7919) % 9000) + 1000) + '01').repeat(12);
    return `<g opacity=".75">${t(75, y0, 6, s.slice(0, 26), `textLength="${x1 - x0}"`)}${t(75, y1, 6, s.slice(3, 29), `textLength="${x1 - x0}"`)}</g>`;
  };
  // Provinces: each shows a sight everybody knows it by, redrawn, in one of nine frames
  const Prov = (() => {
    const B = 'stroke="none" fill="var(--paper)"';
    const P = (d, o = '') => `<path stroke="none" d="${d}" ${o}/>`, // solid
      W = (d) => `<path ${B} d="${d}"/>`, // left out of the ink
      L = (d, w = 1.4) => `<path fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`,
      K = (d, w = 1) => `<path fill="none" stroke-width="${w}" stroke-linejoin="round" style="stroke:var(--paper)" d="${d}"/>`,
      C = (x, y, r, q = r) => `<ellipse stroke="none" cx="${x}" cy="${y}" rx="${r}" ry="${q}"/>`,
      H = (x, y, r, q = r) => `<ellipse ${B} cx="${x}" cy="${y}" rx="${r}" ry="${q}"/>`,
      R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`,
      G = (t, s) => `<g transform="${t}">${s}</g>`,
      // a roof with curved eaves: middle, eaves, width, height, width of the ridge
      roof = (x, y, w, h, t = w * 0.3) =>
        `M${x - w / 2} ${y - 2.2}Q${x - t / 2 - (w - t) * 0.16} ${y - h * 0.38} ${x - t / 2} ${y - h}H${x + t / 2}Q${x + t / 2 + (w - t) * 0.16} ${y - h * 0.38} ${x + w / 2} ${y - 2.2}L${x + w / 2 - 2.4} ${y}H${x - w / 2 + 2.4}Z`,
      // a round roof: the eaves bulge towards the front
      cone = (x, y, w, h, t) =>
        `M${x - w / 2} ${y - 2}Q${x - t / 2 - (w - t) * 0.14} ${y - h * 0.45} ${x - t / 2} ${y - h}H${x + t / 2}Q${x + t / 2 + (w - t) * 0.14} ${y - h * 0.45} ${x + w / 2} ${y - 2}Q${x} ${y + 2.6} ${x - w / 2} ${y - 2}Z`,
      wave = (y, a = 4, b = 56, w = 1.3) => L(`M${a} ${y}${'q2.500 -2.400 5 0t5 0'.repeat(Math.floor((b - a) / 10))}`, w),
      door = (x, y, w, h) => `M${x - w / 2} ${y}V${y - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2}V${y}Z`,
      up = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
    // every sight stands in a box of 60 by 48
    const M = {
      北京: () =>
        C(30, 1.5, 1.7) +
        P(
          cone(30, 13, 23, 11, 2) +
            cone(30, 23.5, 33, 7, 15) +
            cone(30, 34, 44, 7, 24) +
            R(23, 11, 14, 7) +
            R(18.5, 21, 23, 8) +
            R(15, 33, 30, 8),
        ) +
        K(
          'M22 14.300Q30 17 38 14.300M17 24.800Q30 28.500 43 24.800M26.500 5.500 24 11.500M30 4V12.500M33.500 5.500 36 11.500M24 18 21 22M30 18V23M36 18 39 22M21 28.500 17.500 32.500M30 28.500V34M39 28.500 42.500 32.500',
          0.8,
        ) +
        K('M19.500 35V41M24.500 36V41M35.500 36V41M40.500 35V41', 1) +
        W(R(27.5, 36, 5, 5)) +
        P(R(9, 41.5, 42, 2.6) + R(4, 45, 52, 3)),
      天津: () =>
        `<circle cx="30" cy="21" r="17" fill="none" stroke-width="2"/><circle cx="30" cy="21" r="13.500" fill="none" stroke-width=".8"/>` +
        L(
          up(
            12,
            (i) => `M30 21L${(30 + 17 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(21 + 17 * Math.sin((i * Math.PI) / 6)).toFixed(1)}`,
          ),
          0.7,
        ) +
        up(12, (i) =>
          C((30 + 18.5 * Math.cos((i * Math.PI) / 6 + 0.26)).toFixed(1), (21 + 18.5 * Math.sin((i * Math.PI) / 6 + 0.26)).toFixed(1), 1.9),
        ) +
        C(30, 21, 2.6) +
        L('M30 21 20 41M30 21 40 41', 2.2) +
        P(R(2, 40, 56, 3)) +
        wave(46.5),
      河北: () =>
        P('M0 31Q30 15 60 31V43H54Q30 18 6 43H0Z') +
        W(door(10, 36, 4, 6) + door(16, 31.5, 3, 4.5) + door(50, 36, 4, 6) + door(44, 31.5, 3, 4.5)) +
        L('M0 27Q30 11 60 27', 1) +
        L(
          up(9, (i) => `M${6 + i * 6} ${(31 - 32 * ((6 + i * 6) / 60) * (1 - (6 + i * 6) / 60)).toFixed(1)}v-4`),
          1,
        ) +
        wave(46.5, 10, 50),
      山西: () =>
        L('M30 9V0', 1.3) +
        C(30, 3.5, 1.5) +
        P(
          roof(30, 12, 26, 6, 3) +
            up(4, (i) => roof(30, 19 + i * 7, 29 + i * 4, 3.4, 19 + i * 3.4)) +
            up(5, (i) => R(21.5 - i * 1.7, 11 + i * 7, 17 + i * 3.4, 5)) +
            R(9, 45, 42, 3),
        ) +
        K(
          up(5, (i) => up(4, (j) => `M${30 + (j - 1.5) * (4.2 + i * 0.9)} ${12.5 + i * 7}v3`)),
          0.8,
        ) +
        W(door(30, 45, 5, 5)),
      内蒙古: () =>
        P('M7 26Q16 12 26 11H34Q44 12 53 26Z' + R(25, 7, 10, 3) + R(9, 28, 42, 15)) +
        K('M30 11.500V26M21 13 15 26M39 13 45 26', 0.9) +
        W(R(24, 29.5, 12, 13.5)) +
        P(R(26, 31.5, 3.6, 11.5) + R(30.4, 31.5, 3.6, 11.5)) +
        K('M10 29 16 42M16 29 22 42M16 29 10 42M22 29 16 42M38 29 44 42M44 29 50 42M44 29 38 42M50 29 44 42', 0.8) +
        L('M2 46.500H58', 1.6) +
        L('M4 46V41M2 46 1 42M56 46V41M58 46 59 42', 1),
      辽宁: () =>
        C(30, 2.5, 1.7) +
        P(
          roof(30, 15, 29, 11, 3) +
            R(20, 15, 20, 3.5) +
            roof(30, 26, 46, 7.5, 22) +
            R(12, 26, 36, 3) +
            up(6, (i) => R(12.5 + i * 6.5, 28, 2.4, 13)) +
            R(8, 41, 44, 2) +
            R(4, 44, 52, 4),
        ) +
        P(R(22, 32, 16, 9)) +
        W(R(25, 33, 4.4, 8) + R(30.6, 33, 4.4, 8)) +
        K('M30 4V15M24 7 20 15M36 7 40 15M21 19 14 26M30 19V26M39 19 46 26', 0.8),
      吉林: () =>
        P('M0 40 6 21 11 26 19 5 26 17 31 11 37 19 44 3 51 19 55 16 60 40Q48 48 30 48 12 48 0 40Z') +
        W(
          'M19 5 14.800 16 17.800 13.500 19.500 18 22 13 24 13.700ZM44 3 39.800 13 42.800 11 44.800 16 47 10.500 47.700 11.500ZM31 11 28.700 14 30.500 13.500 32 16 33.800 14.600Z',
        ) +
        L('M11 26 19 5 26 17 31 11 37 19 44 3 51 19', 1.2) +
        `<ellipse ${B} cx="30" cy="37" rx="20" ry="6"/>` +
        L('M18 36H28M33 34.500H43M23 39.500H38', 1.1),
      黑龙江: () =>
        L('M30 5V-2M28 0H32', 1.2) +
        P(
          'M30 3Q32 7 37.500 11 43 16 39 22H21Q17 16 22.500 11 28 7 30 3Z' +
            R(22, 23.5, 16, 7) +
            'M12 48V34L30 30 48 34V48Z' +
            R(3, 32, 10, 16) +
            R(47, 32, 10, 16) +
            'M3 31 8 20 13 31ZM47 31 52 20 57 31Z',
        ) +
        L('M8 20V16M52 20V16', 1.1) +
        K('M30 5V22M25.500 10Q22.500 16 25 22M34.500 10Q37.500 16 35 22', 0.8) +
        W(
          up(4, (i) => door(24.5 + i * 3.7, 30, 2, 5)) +
            door(30, 48, 7, 12) +
            door(20, 45, 4, 7.5) +
            door(40, 45, 4, 7.5) +
            door(8, 44, 3.4, 7) +
            door(52, 44, 3.4, 7),
        ),
      上海: () =>
        L('M28 8V-2', 1.3) +
        C(28, 7, 2.1) +
        C(28, 15.5, 4.6) +
        C(28, 34, 7.6) +
        P(R(25, 18, 1.8, 30) + R(27.1, 18, 1.8, 30) + R(29.2, 18, 1.8, 30)) +
        L('M24 38 17 48M32 38 39 48', 1.8) +
        K('M20 34H36M23.500 15.500H32.500', 0.9) +
        P('M43 48V13Q46 7 50 5V48ZM52 48V18L58 14V48Z' + R(1, 30, 6, 18) + R(8, 24, 7, 24)) +
        W('M53.800 20 56.200 18.400V22H53.800Z') +
        K('M43 20 50 15M43 28 50 23M43 36 50 31M9.500 28H13.500M9.500 32H13.500M9.500 36H13.500M9.500 40H13.500', 0.8),
      江苏: () =>
        P(R(2, 11, 56, 37) + roof(30, 10, 60, 6, 52)) +
        H(30, 30, 15.5) +
        `<circle cx="30" cy="30" r="13.500" fill="none" stroke-width=".9"/>` +
        P(roof(32, 27, 17, 7, 2) + R(26, 27, 1.5, 11) + R(36.5, 27, 1.5, 11) + R(24, 37, 16, 2)) +
        L('M20 39Q20 30 23 22M21 30 17.500 27M22 26 26 24', 1) +
        W('M8.500 25 13 29.500 8.500 34 4 29.500ZM51.500 25 56 29.500 51.500 34 47 29.500Z') +
        L('M6.200 27.200 10.800 31.800M10.800 27.200 6.200 31.800M49.200 27.200 53.800 31.800M53.800 27.200 49.200 31.800', 0.8),
      浙江: () => {
        const s =
          C(30, 3, 1.5) +
          C(30, 6.5, 2.6) +
          P(roof(30, 15, 19, 6, 5)) +
          C(30, 22.5, 8.4, 7.4) +
          H(30, 22.5, 2.7) +
          H(23.8, 22.5, 1.3, 2.2) +
          H(36.2, 22.5, 1.3, 2.2) +
          P(R(26.5, 30.5, 7, 3) + 'M22 40 25 34H35L38 40Z');
        return s + G('translate(-4 18) scale(.5)', s) + G('translate(34 18) scale(.5)', s) + wave(42.5, 5, 55) + wave(46.5, 15, 45);
      },
      安徽: () =>
        L('M5 48V24H15V17H24V10H36V17H45V24H55V48', 1.5) +
        P(
          up(5, (i) => {
            const x = [1.5, 11.5, 20.5, 33, 42][i],
              y = [21, 14, 7, 14, 21][i],
              w = [14, 13, 19, 13, 16][i];
            return `M${x} ${y - 1.6}L${x + 2} ${y}H${x + w - 2}L${x + w} ${y - 1.6}V${y + 2}L${x + w - 2} ${y + 3.4}H${x + 2}L${x} ${y + 2}Z`;
          }) +
            roof(30, 31, 18, 4, 13) +
            door(30, 48, 8, 14) +
            R(12, 31, 4, 4) +
            R(44, 31, 4, 4) +
            R(28, 18, 4, 4),
        ) +
        L('M1 48H59', 1.4),
      福建: () =>
        P('M4 18V38Q8 48 30 48 52 48 56 38V18Z') +
        `<ellipse cx="30" cy="17" rx="29" ry="11.500" stroke="none"/>` +
        H(30, 15.5, 16.5, 5.6) +
        `<ellipse cx="30" cy="16.500" rx="8" ry="2.600" fill="none" stroke-width="1.400"/>` +
        K('M1.500 20Q8 31 30 31 52 31 58.500 20', 1.3) +
        K(
          up(9, (i) => {
            const a = Math.PI * (0.1 + i * 0.1);
            return `M${(30 - 17.5 * Math.cos(a)).toFixed(1)} ${(16.5 + 6 * Math.sin(a)).toFixed(1)}L${(30 - 27 * Math.cos(a)).toFixed(1)} ${(18 + 10 * Math.sin(a)).toFixed(1)}`;
          }),
          0.6,
        ) +
        W(door(30, 48, 7, 10) + up(6, (i) => R([8, 14, 20, 37.5, 43.5, 49.5][i], [30, 33, 34.3, 34.3, 33, 30][i], 2.5, 2.6))),
      江西: () =>
        `<path d="M25.500 2H34.500L33.500 8Q34 11 38 14 46 20 43 31 41 40 37 46H23Q19 40 17 31 14 20 22 14 26 11 26.500 8Z" fill="var(--paper)" stroke-width="1.800" stroke-linejoin="round"/>` +
        P('M24.500 14.500H35.500L38.500 17H21.500ZM20.500 40H39.500L38 43H22Z') +
        L('M26.500 9H33.500M26 11.500H34', 1) +
        C(30, 28.5, 2.3) +
        up(6, (i) => G(`rotate(${i * 60} 30 28.500)`, `<ellipse cx="30" cy="23.300" rx="2" ry="2.900" stroke="none"/>`)) +
        L(
          'M18.500 24Q20 21 22.500 23 23.500 26 20.500 26M41.500 24Q40 21 37.500 23 36.500 26 39.500 26M19.500 34Q22 36 24.500 34M40.500 34Q38 36 35.500 34',
          1.1,
        ) +
        P('M6 48Q4 40 8 38 12 40 10 48ZM50 48Q48 40 52 38 56 40 54 48Z') +
        L('M3 48H57', 1.4),
      山东: () =>
        P('M0 48 9 27 15 32 26 14H34L44 30 50 25 60 48Z') +
        `<circle cx="51" cy="12" r="5" fill="none" stroke-width="1.500"/>` +
        P(R(23.5, 7, 13, 9.5) + roof(30, 7.5, 18, 5, 7), 'style="stroke:var(--paper);stroke-width:1"') +
        W(door(30, 16.5, 4, 6) + 'M28.500 17H31.500L32 25 29.500 32 36 48H24L26 38 25.500 31 28.500 25Z') +
        L('M28.300 21H31.800M28 25H32M26.500 29H30.500M25.800 33H30M26 37H31.500M25.500 41H33M24.800 45H34.500', 0.9) +
        K('M9 27 12 38M50 25 46 38M40 24 41 34', 0.9),
      河南: () =>
        L('M15 12V3H24V12M36 12V3H45V12', 2.6) +
        P(R(8, 11, 44, 4) + 'M10 16H50L48.500 35H11.500Z' + 'M12 35H18.500L17.500 48H13ZM41.500 35H48L47 48H42.500Z') +
        P('M22 36H26L25.500 45H22.500ZM34 36H38L37.500 45H34.500Z') +
        K('M14 19H46L45 31.500H15Z', 1) +
        K('M30 20V31M19 23Q24 20 27 25M41 23Q36 20 33 25M19 29Q22 31 25 28M41 29Q38 31 35 28', 1) +
        H(23.5, 26, 1.5) +
        H(36.5, 26, 1.5),
      湖北: () =>
        P(
          'M30 0 31.500 4H28.500Z' +
            roof(30, 12, 25, 8, 4) +
            R(21, 12, 18, 4) +
            roof(30, 21, 35, 5.4, 19) +
            R(17.5, 21, 25, 4) +
            roof(30, 30, 42, 5.4, 26) +
            R(14.5, 30, 31, 4) +
            roof(30, 39, 49, 5.4, 32) +
            R(11, 39, 38, 6) +
            R(5, 45.5, 50, 2.5),
        ) +
        K(
          'M25 12.500V15.500M35 12.500V15.500M22.500 21.500V24.500M30 21.500V24.500M37.500 21.500V24.500M20 30.500V33.500M26.700 30.500V33.500M33.300 30.500V33.500M40 30.500V33.500M17 39.500V45M23 39.500V45M37 39.500V45M43 39.500V45',
          0.9,
        ) +
        W(R(27, 40, 6, 5)) +
        L('M44 7Q47 3.500 49.500 6.500 52 2.500 57 3.500M49.500 6.500 47 9', 1.3),
      湖南: () =>
        P(
          'M1 48 2.500 31 5 28 4.500 25 10 23.500 11.500 30 12.500 48ZM14 48 15.500 33 13.500 27 15 15 14 11 17.500 6 23.500 4.500 25 10 24 17 26 24 25 35 27 48ZM28.500 48 30 34 29.500 29 33 25.500 37 27 37 35 38.500 48ZM40 48 41 36 39.500 24 41.500 14 41 8 45 3 49.500 2 51.500 8 50.500 18 52 27 51 38 52.500 48ZM54 48 54.500 36 57 32 59.500 34 60 48Z',
        ) +
        P(
          'M15 11 17 5 19 10ZM18.500 7 21-.5 23.500 7ZM42.500 6 44.500 0 46.500 5ZM46.500 4 49-3 51 4.500ZM5.500 25.500 7.300 19.500 9.300 25ZM32 27.500 34 21 36 27.500Z',
        ) +
        K(
          'M15.500 16H21M17.500 21H24M14.500 26H19M18 31H25M42 13H46M43.500 19H50M40.500 25H45M44 31H51M5 33H9M31 32H35M19.500 8 19 16M22 21 21.500 31M46.500 7V13M47 19 46.500 31',
          0.9,
        ) +
        W('M0 40Q9 36.500 18 39T36 38.500 60 37V39.300Q48 41.500 37 41T18 41.800 0 42.300Z'),
      广东: () =>
        L('M30 8V-2', 1.3) +
        `<ellipse cx="30" cy="10" rx="6.500" ry="2" stroke="none"/>` +
        L('M23.500 10Q31 28 20 47M36.500 10Q29 28 40 47M26 11.500Q34 28 35 47M34 11.500Q26 28 25 47', 1.2) +
        L('M25 15H35M26 19H34M26.700 23H33.300M26.800 27H33.200M26.400 31H33.600M25.300 35H34.700M23.800 39H36.200M22 43H38', 0.8) +
        P(R(2, 34, 6, 14) + 'M9 48V27L12 23 15 27V48Z' + R(44, 29, 6, 19) + R(51.5, 36, 6.5, 12)) +
        K('M4 37H6M4 40H6M4 43H6M12 29V45M46 32H48M46 35.500H48M46 39H48M46 42.500H48M53.500 39H56M53.500 42.500H56', 0.9) +
        L('M1 48H59', 1.4),
      广西: () =>
        L('M1 42 6 24Q9 17 12 24L15 32M52 30Q55 20 58 28L60 42', 1.1) +
        P('M9 42Q7 26 17 19 22 15 29 14 39 12 46 18 53 24 52 34L51 42H45.500Q47 34 43.500 31 38.500 30 38 42Z') +
        P('M26.500 14.500V9L29 5 31.500 9V14.500Z') +
        L('M29 5V1.500', 1) +
        H(44, 24, 1.1) +
        K('M17 25Q22 21 27 22M14 33Q20 29 28 31M31 20Q36 18 40 21', 0.9) +
        wave(45, 4, 56) +
        wave(48.3, 14, 46, 1),
      海南: () => {
        const f =
            'M30 15Q22 8 12 15 21 13 30 15ZM30 15Q19 14 14 25 21 18 30 15ZM30 15Q38 8 48 15 39 13 30 15ZM30 15Q41 14 46 25 39 18 30 15ZM30 15Q24 4 16 5 25 8 30 15ZM30 15Q36 4 44 5 35 8 30 15Z',
          s = P(f) + C(28.5, 17, 1.8) + C(32, 17.3, 1.8);
        return (
          s +
          L('M30 16Q33 30 27 43', 2.6) +
          G('translate(31 15) scale(.55)', s + L('M30 16Q27 34 31 50', 3)) +
          `<circle cx="9" cy="31" r="5.500" fill="none" stroke-width="1.500"/>` +
          P('M18 44Q30 38 54 44Z') +
          wave(47, 4, 56)
        );
      },
      重庆: () =>
        L('M0 6 60 11M0 9.500 60 14.500', 1.1) +
        L('M30 9V17', 1.8) +
        P(R(25, 8, 10, 3)) +
        P('M16 17H44Q47 17 47 20V31Q47 35 43 35H17Q13 35 13 31V20Q13 17 16 17Z') +
        W(R(16, 20, 6.2, 7) + R(23.6, 20, 5.7, 7) + R(30.7, 20, 5.7, 7) + R(37.8, 20, 6.2, 7)) +
        K('M13.500 30H46.500', 0.9) +
        P('M0 43V33H4V29H8V37H11V43ZM49 43V36H52V27H56V32H60V43Z') +
        wave(42.5, 14, 46) +
        wave(47, 4, 56),
      四川: () =>
        C(14.5, 11, 6) +
        C(45.5, 11, 6) +
        `<path d="M30 6Q50 6 50 26 50 43 30 43 10 43 10 26 10 6 30 6Z" fill="var(--paper)" stroke-width="1.800"/>` +
        G('rotate(28 20.500 24)', C(20.5, 24, 4.6, 6.2)) +
        G('rotate(-28 39.500 24)', C(39.5, 24, 4.6, 6.2)) +
        H(21.5, 23, 1.6) +
        H(38.5, 23, 1.6) +
        C(30, 31, 3, 2) +
        L('M30 33V35.500M30 35.500Q27 38.500 24.500 36M30 35.500Q33 38.500 35.500 36', 1.3) +
        L('M4 48V16M4 26 9 20M4 34 0 29M56 48V16M56 26 51 20M56 34 60 29', 1.5) +
        K('M2.500 22H5.500M2.500 31H5.500M2.500 40H5.500M54.500 22H57.500M54.500 31H57.500M54.500 40H57.500', 0.9),
      贵州: () =>
        P('M0 14 8 11 16 13 22 10 30 12 38 10 46 13 54 11 60 14V34L55 36 50 33 46 37 14 37 10 33 4 36 0 33Z') +
        W('M12 13.500H19L20 38H11ZM21.500 11.500H29.500L30 38H21ZM32 12H40L41 38H32ZM42.500 13H48L49.500 38H43Z') +
        L('M14.500 16V35M17 20V37M24 14V33M27 18V37M34.500 15V36M37.500 19V34M45 17V36', 0.9) +
        P('M2 11Q2 6 6 6 7 2 11 4 15 4 14 9ZM46 10Q46 5 50 5 53 2 56 5 60 6 58 11Z') +
        C(14, 39, 3.5, 1.6) +
        C(25, 40, 4, 1.8) +
        C(37, 40, 4, 1.8) +
        C(47, 39, 3.5, 1.6) +
        wave(44, 4, 56) +
        wave(47.8, 14, 46, 1),
      云南: () => {
        const s =
          L('M30 7V0', 1.2) +
          P('M25.500 46Q23 24 26.500 11 28 7 30 6 32 7 33.500 11 37 24 34.500 46Z') +
          K(
            up(12, (i) => `M22 ${12.5 + i * 2.5}H38`),
            0.8,
          ) +
          W(door(30, 46, 3, 4.5));
        return (
          L('M0 32 8 18 14 25 21 12M39 13 46 24 52 17 60 31', 1.1) +
          s +
          G('translate(-7.500 16) scale(.65)', s) +
          G('translate(28.500 16) scale(.65)', s) +
          P(R(2, 46, 56, 2))
        );
      },
      西藏: () =>
        P('M1 48 5 31H13V26H20L21 15H39L40 26H47V29H55L59 48Z' + roof(25, 14, 9, 4, 4) + roof(35, 14, 9, 4, 4) + roof(30, 9.5, 11, 5, 4)) +
        K('M20 26 18.500 40M40 26 41.500 40M5 31 13 31M47 29 55 29', 1.1) +
        W(
          up(4, (r) => up(5, (i) => R(23 + i * 3, 18 + r * 4.6, 1.5, 2.2))) +
            up(2, (r) => up(3, (i) => R(7.5 + i * 3.6, 33.5 + r * 4.4, 1.4, 2) + R(43.5 + i * 3.6, 33.5 + r * 4.4, 1.4, 2))),
        ) +
        K('M3 46 17 41 30 46 43 41 57 46M17 41 24 38.500M43 41 36 38.500', 1.3),
      陕西: () =>
        L('M30 5V-1', 1.4) +
        P(
          'M26 7 30 3 34 7Z' +
            up(
              7,
              (i) =>
                `M${24.5 - i * 1.75} ${8 + i * 5.3}H${35.5 + i * 1.75}L${36.3 + i * 1.75} ${11.8 + i * 5.3}H${23.7 - i * 1.75}Z` +
                R(21.5 - i * 1.75, 12 + i * 5.3, 17 + i * 3.5, 1.1),
            ) +
            R(5, 45.4, 50, 2.6),
        ) +
        W(up(7, (i) => door(30, 11.8 + i * 5.3, 2.6, 3))) +
        W(door(30, 44, 4, 4)) +
        K(
          up(5, (i) => `M${24.5 - i * 1.4} ${19 + i * 5.3}v3M${35.5 + i * 1.4} ${19 + i * 5.3}v3`),
          0.8,
        ) +
        L('M2 45Q5 36 8 45M52 45Q55 36 58 45', 1.2),
      甘肃: () =>
        P('M0 30Q10 12 22 9 31 20 42 27 50 20 60 24V48H0Z') +
        K('M22 9Q17 20 24 28 31 33 42 27M8 20Q10 28 4 36M50 23Q46 30 52 35', 1) +
        W('M10 36Q30 53 50 35 32 42.500 10 36Z') +
        L('M20 41.500Q30 45 40 41', 0.9) +
        `<circle cx="47" cy="10" r="5" fill="none" stroke-width="1.500"/>` +
        P(roof(45, 33.5, 9, 4, 2) + R(42, 33, 1.2, 4) + R(46.8, 33, 1.2, 4), 'style="stroke:var(--paper);stroke-width:.7"'),
      青海: () => {
        const s =
          C(30, 1, 1.5) +
          P(
            'M25.500 5H34.500L33 7H27ZM27 17.500 29 7.500H31L33 17.500Z' +
              R(25, 18.5, 10, 2.6) +
              'M22 34Q17 23 24 22H36Q43 23 38 34Z' +
              R(20, 35.2, 20, 2.6) +
              R(17, 39, 26, 2.8) +
              R(14, 43, 32, 5),
          ) +
          K('M26 10H34M26 12.500H34M26 15H34', 0.8) +
          W(door(30, 32.5, 5, 7.5));
        return s + G('translate(-6.500 21.100) scale(.56)', s) + G('translate(32.900 21.100) scale(.56)', s);
      },
      宁夏: () =>
        L('M0 30 7 19 12 24 19 12 24 19M37 17 43 9 49 20 54 15 60 28', 1.2) +
        P('M12 43Q16 20 25 11 30 7 35 11 44 20 48 43Z') +
        K('M23 17H37M19.500 22.500H40.500M17 28H43M15 33.500H45M13.500 39H46.500', 1) +
        W(up(4, (r) => up(3 + r, (i) => R(30 + (i - (2 + r) / 2) * 5.5 - 0.7, 19 + r * 5.5, 1.4, 1.6)))) +
        P('M1 48V39L3.500 36 6 39V48ZM54 48V39L56.500 36 59 39V48Z' + R(0, 45, 60, 3)),
      新疆: () =>
        P('M20 48 24 9Q27 3 28 2 29 3 32 9L36 48Z') +
        L('M28 3V-2', 1.2) +
        K(
          'M23.500 13H32.500M23 18 25 15.500 28 18 31 15.500 33 18M22.500 20.500H33.500M22 26 25 23 28 26 31 23 34 26M21.700 28.500H34.300M21 34.500 24.500 31 28 34.500 31.500 31 35 34.500M20.800 37H35.200M20 43 24 39.500 28 43 32 39.500 36 43M20 45.500H36',
          0.9,
        ) +
        P(
          R(38, 26, 20, 22) +
            'M37 26V23H39.500V21H42V23H45V21H47.500V23H50V21H52.500V23H55V21H57.500V23H59V26Z' +
            R(1, 37, 18, 11) +
            'M3 36.500A7 7 0 0 1 17 36.500Z',
        ) +
        W('M42.500 48V36Q43 31 48 28.500 53 31 53.500 36V48Z') +
        P('M45 48V38Q45.500 34 48 32.500 50.500 34 51 38V48Z') +
        W(door(6.5, 48, 3.4, 7) + door(13.5, 48, 3.4, 7)),
      台湾: () =>
        L('M30 6V-2', 1.3) +
        P(
          'M27.500 9 28.300 4H31.700L32.500 9Z' +
            R(25.5, 9.4, 9, 2.4) +
            up(7, (i) => `M${22.7} ${12.6 + i * 3.9}H${37.3}L${35.8} ${16 + i * 3.9}H${24.2}Z`) +
            'M23.500 40H36.500L39 48H21Z',
        ) +
        W(R(28.7, 43, 2.6, 5)) +
        H(30, 41.6, 1.1) +
        L('M0 42Q7 30 13 35T21 42M39 41Q45 27 51 33T60 41', 1.2) +
        P(R(3, 41, 5, 7) + R(9.5, 38, 5, 10) + R(44, 39, 5, 9) + R(51, 42, 6, 6)) +
        L('M0 48H60', 1.3),
      香港: () =>
        P('M6 37Q16 42 32 41 46 40 56 33L51 45H13Z') +
        P('M29 1Q46 9 46 35L24 37Q29 20 29 1ZM21 9Q25 22 21 36L8 35Q17 24 21 9ZM49 14Q57 20 56 31L49 32Q51 22 49 14Z') +
        K(
          'M30 9 40 10M30 16 44 17.500M29 23 45.500 24.500M27 30 46 30M21 17 17.500 17M22 23 14 23.500M22 29 11 29.500M50.500 20 54 20.500M50.500 26 56 26',
          1,
        ) +
        L('M29 1V37', 1) +
        wave(48, 4, 56),
      澳门: () =>
        L('M30 4V-2M28 0H32', 1.3) +
        P(
          'M21 11 30 3 39 11Z' +
            R(21, 11.6, 18, 8) +
            'M17 29.500V23Q17 20 20.500 20H39.500Q43 20 43 23V29.500Z' +
            R(6, 30.3, 48, 7.5) +
            R(6, 38.5, 48, 9.5) +
            'M8 29.500 9.500 23 11 29.500ZM49 29.500 50.500 23 52 29.500ZM12.500 29.500Q12.500 24 16.300 23V29.500ZM47.500 29.500Q47.500 24 43.700 23V29.500Z',
        ) +
        W(
          door(30, 19, 3.4, 6) +
            door(30, 29, 4, 7.5) +
            R(21.5, 23.5, 3, 5) +
            R(35.5, 23.5, 3, 5) +
            R(12.5, 32, 4, 5) +
            R(21, 32, 4, 5) +
            R(28, 32, 4, 5) +
            R(35, 32, 4, 5) +
            R(43.5, 32, 4, 5) +
            R(26.5, 40, 7, 8) +
            R(13, 41, 5, 7) +
            R(42, 41, 5, 7),
        ) +
        K('M10 30.500V48M19 30.500V48M23.300 39V48M36.700 39V48M41 30.500V48M50 30.500V48', 0.9),
    };
    // [frame, size of the picture]
    const F = {
      北京: 'seal',
      天津: 'round',
      河北: 'oval',
      山西: 'arch',
      内蒙古: 'flower',
      辽宁: 'oct',
      吉林: 'ticket',
      黑龙江: 'hex',
      上海: 'oct',
      江苏: 'flower',
      浙江: 'round',
      安徽: 'seal',
      福建: 'oval',
      江西: 'flower',
      山东: 'arch',
      河南: 'seal',
      湖北: 'hex',
      湖南: 'ticket',
      广东: 'round',
      广西: 'fan',
      海南: 'flower',
      重庆: 'ticket',
      四川: 'round',
      贵州: 'oct',
      云南: 'oval',
      西藏: 'hex',
      陕西: 'arch',
      甘肃: 'fan',
      青海: 'oct',
      宁夏: 'seal',
      新疆: 'arch',
      台湾: 'ticket',
      香港: 'fan',
      澳门: 'hex',
    };
    const line = (d, w = 1, o = '') => `<path fill="none" stroke-width="${w}" stroke-linejoin="round" d="${d}" ${o}/>`,
      ring = (r, w) => `<circle cx="75" cy="55" r="${r}" fill="none" stroke-width="${w}"/>`,
      pic = (n, x, y, s) => G(`translate(${x} ${y}) scale(${s})`, M[n]());
    const petals = (r, q, n = 8) =>
      `M${Array.from({ length: n }, (_, i) => {
        const a = (i * 2 * Math.PI) / n - Math.PI / 2 - Math.PI / n;
        return `${(75 + r * Math.cos(a)).toFixed(1)} ${(55 + r * Math.sin(a)).toFixed(1)}`;
      })
        .map((p, i) => (i ? `A${q} ${q} 0 0 1 ${p}` : p))
        .join(
          '',
        )}A${q} ${q} 0 0 1 ${(75 + r * Math.cos(-Math.PI / 2 - Math.PI / n)).toFixed(1)} ${(55 + r * Math.sin(-Math.PI / 2 - Math.PI / n)).toFixed(1)}Z`;
    // t and fit are those of the other stamps; n province, z its name as shown, o date and count
    return (n, z, o, t, fit, en) => {
      const pair = (y, s) => {
        const q = en ? s * 0.74 : s,
          a = Math.min([...z].length * (en ? q * 0.58 : q), 60),
          c = o.cnt ? [...o.cnt].length * (en ? 4.3 : 5) + 5 : 0,
          x = 75 - (a + c) / 2;
        return name(x + a / 2, y, s, 60) + t(x + a + c / 2 + 2.5, y - 1, 8.5, o.cnt);
      };
      const name = (x, y, s, w, e = '') => (en ? fit(x, y - s * 0.1, s * 0.74, z, w, 'class="se" ' + e) : t(x, y, s, z, 'class="se" ' + e)),
        inv = 'fill="var(--paper)" stroke="none"';
      return {
        round: () =>
          ring(51.5, 2.6) +
          ring(47.5, 0.9) +
          pic(n, 48.6, 13.5, 0.88) +
          line('M31 60.500H119M31 74.500H119', 1.2) +
          o.date(75, 71.5, 12.5) +
          name(75, 88.5, 13, 50) +
          t(75, 97.5, 7.5, o.cnt),
        oval: () =>
          `<ellipse cx="75" cy="55" rx="72" ry="49" fill="none" stroke-width="2.600"/><ellipse cx="75" cy="55" rx="67.500" ry="44.500" fill="none" stroke-width=".9"/>` +
          pic(n, 45.6, 15, 0.98) +
          pair(80, 14) +
          o.date(75, 92.5, 10.8),
        seal: () =>
          `<rect x="18" y="5" width="114" height="100" rx="3" fill="none" stroke-width="3.400"/><rect x="104" y="11" width="22" height="88" rx="1.500" stroke="none"/>` +
          (en
            ? `<text transform="translate(119.500 55) rotate(-90)" font-size="13" class="se" ${inv}>${z}</text>`
            : [...z]
                .map((c, i, a) => t(115, 60.5 + (i - (a.length - 1) / 2) * (a.length > 2 ? 21 : 27), 17, c, 'class="se" ' + inv))
                .join('')) +
          pic(n, 28, 16, 1.15) +
          o.date(62, 86, 12) +
          t(62, 98, 8.5, o.cnt),
        arch: () =>
          line('M23 104V46Q24 5 75 5 126 5 127 46V104Z', 2.8) +
          line('M28 99V47Q29 10 75 10 121 10 122 47V99Z', 0.9) +
          pic(n, 47.4, 17, 0.92) +
          pair(80.5, 14.5) +
          line('M34 84.500H116', 0.9) +
          o.date(75, 95, 11),
        flower: () =>
          line(petals(47, 20.5), 2.6) +
          line(petals(43, 18.8), 0.9) +
          pic(n, 48, 16.5, 0.9) +
          name(75, 76, 14, 60) +
          o.date(75, 88, 11) +
          t(75, 97.5, en ? 6.5 : 7.5, o.cnt),
        oct: () =>
          line('M29 5H121L143 27V83L121 105H29L7 83V27Z', 2.8) +
          `<path stroke="none" d="M32 10H118L128 20V25H22V20Z"/>` +
          fit(75, 22, en ? 10 : 12.5, en ? z : [...z].join(' '), 84, 'class="se" ' + inv) +
          line('M12 30H138V80.500L119 100H31L12 80.500Z', 0.9) +
          pic(n, 48, 33, 0.9) +
          (en ? o.date(58, 92.5, 11) + t(112, 92, 7.5, o.cnt) : o.date(64, 92.5, 11) + t(109, 92, 8, o.cnt)),
        ticket: () =>
          line('M14 8H136A8 8 0 0 0 144 16V94A8 8 0 0 0 136 102H14A8 8 0 0 0 6 94V16A8 8 0 0 0 14 8Z', 2.6) +
          line('M79 14V96', 1.2, 'stroke-dasharray="1.500 3"') +
          pic(n, 12.5, 28.5, 1.03) +
          name(110.5, 44, 19, 52) +
          line('M88 52H133', 0.9) +
          o.date(110.5, 66, 8.7) +
          t(110.5, 81.5, 9.5, o.cnt),
        hex: () =>
          line('M27 6H123L147 55 123 104H27L3 55Z', 2.8) +
          line('M30.500 11H119.500L141 55 119.500 99H30.500L9 55Z', 0.9) +
          pic(n, 45, 16, 1) +
          pair(81, 14.5) +
          o.date(75, 94, 11),
        fan: () =>
          line('M4 32Q75 -18 146 32L116 103Q75 86 34 103Z', 2.8) +
          line('M11 33.500Q75 -10.500 139 33.500L112.500 95Q75 80.500 37.500 95Z', 0.9) +
          pic(n, 50, 15, 0.84) +
          pair(70, 13) +
          o.date(75, 81.5, 10.5),
      }[F[n]]();
    };
  })();
  const E = {
    eu(d, o) {
      return E.eu0(d, o, 1);
    },
    eu0([, c, p, v], o, s) {
      return (
        R(6, 8, 138, 94, 1, 3, 'stroke-dasharray="118 2 60 3 90 1.500 40 2"') +
        (s
          ? `<circle cx="26" cy="27" r="13.500" fill="none" stroke-width="2.800" stroke-linecap="round" stroke-dasharray=".1 6.970"/>`
          : `<circle cx="26" cy="27" r="13.500" fill="none" stroke-width="1.600"/>`) +
        fit(26, 30.5, 10.5, c, 19) +
        R(92, 14, 46, 24, 0, 1.4) +
        veh(v || 'plane', 95, 16) +
        o.date(75, 63, 20) +
        R(13, 78, 24, 17, 0, 1.6) +
        L('M9 86.500H29M24 81.500 29.500 86.500 24 91.500', 2) +
        fit(138, 84, 11.5, p, 92, 'text-anchor="end"') +
        t(138, 96, 9, o.cnt, 'text-anchor="end"')
      );
    },
    cn(d, o) {
      const id = 'sa' + uid++;
      return (
        `<circle cx="75" cy="55" r="50" fill="none" stroke-width="2.400"/><circle cx="75" cy="55" r="40.500" fill="none" stroke-width="1"/><path id="${id}" d="M75 55m-43.500 0a43.500 43.500 0 1 1 87 0a43.500 43.500 0 1 1 -87 0" fill="none" stroke="none"/><text font-size="5.600" text-anchor="start"><textPath href="#${id}" textLength="270">${'CHINA·0001·'.repeat(7)}</textPath></text>` +
        t(75, 36, 19, '中国', 'class="se"') +
        t(75, 46, 8, 'CHINA', 'letter-spacing="2"') +
        o.date(75, 62, 13.5) +
        t(75, 76, 10, '北京［入］') +
        t(75, 87, 8, o.cnt)
      );
    },
    circle([, n, p], o) {
      return (
        `<circle cx="75" cy="55" r="50" fill="none" stroke-width="2.400"/><circle cx="75" cy="55" r="33.500" fill="none" stroke-width="1" />` +
        arc(75, 55, 38.5, 38.5, n.length > 16 ? 7 : 8.6, n, 1) +
        arc(75, 55, 45, 45, 8.6, p, 0) +
        star(33.5, 57, 3) +
        star(116.5, 57, 3) +
        t(75, 43, 8.5, 'ENTRY') +
        o.date(75, 59, o.long ? 10.5 : 12.5) +
        t(75, 73, 9, o.cnt)
      );
    },
    oval([, n, p, k = ''], o) {
      return (
        `<ellipse cx="75" cy="55" rx="69" ry="46" fill="none" stroke-width="2.600"/><ellipse cx="75" cy="55" rx="63.500" ry="40.500" fill="none" stroke-width="1"/>` +
        (k.includes('box') ? R(36, 42, 78, 22, 0, 1.4) : '') +
        fit(75, 33, /[a-z]/i.test(n) ? 11 : 15, n, 76) +
        o.date(75, 59, 15) +
        t(75, 76, 10, p) +
        t(75, 87, 8.5, o.cnt) +
        (k.includes('stars')
          ? star(22, 55, 5) + star(128, 55, 5) + star(75, 19, 3.5)
          : veh('plane', 14, 49, 0.42) + L('M122 55H134M130 51 134.500 55 130 59', 1.6))
      );
    },
    hex([, n, p], o) {
      return (
        L('M22 12H128L146 55 128 98H22L4 55Z', 2.8, 'stroke-linejoin="round"') +
        L('M27 18H123L138.500 55 123 92H27L11.500 55Z', 1) +
        fit(75, 34, 11.5, n, 88) +
        `<circle cx="22" cy="55" r="7.500" fill="none" stroke-width="1.200"/>` +
        t(22, 58, 7.5, '61') +
        o.date(77, 60, 16) +
        fit(75, 75, 9.5, p, 88) +
        t(75, 86, 8.5, o.cnt)
      );
    },
    oct([, n, p, k = ''], o) {
      return (
        L('M28 8H122L144 28V82L122 102H28L6 82V28Z', 2.6, 'stroke-linejoin="round"') +
        L('M31 14H119L138 31V79L119 96H31L12 79V31Z', 1) +
        (k.includes('banner')
          ? `<rect x="32" y="19" width="86" height="15" stroke="none"/>` + fit(75, 30.5, 9.5, n, 80, 'fill="var(--paper)" stroke="none"')
          : fit(75, 31, 11, n, 88)) +
        (k.includes('box') ? R(30, 41, 90, 24, 0, 1.4) : '') +
        o.date(75, 59, 16) +
        fit(75, 76, 10, p, 92) +
        t(75, 88, 8.5, o.cnt) +
        (k.includes('plane') ? veh('plane', 17, 22, 0.34) : '')
      );
    },
    tri([, n, p], o) {
      return (
        L('M75 4 145 98H5Z', 2.8, 'stroke-linejoin="round"') +
        L('M75 15 133 92.500H17Z', 1, 'stroke-linejoin="round"') +
        t(75, 40, 8, '2') +
        o.date(75, 58, 13) +
        t(75, 72, 9.5, p) +
        t(75, 84, 8, [o.cnt, n].filter(Boolean).join(' · '))
      );
    },
    barrel([, n, p, k = ''], o) {
      return (
        L('M14 20Q75 -4 136 20 150 55 136 90 75 114 14 90 0 55 14 20Z', 2.8) +
        L('M19 24Q75 3 131 24 143 55 131 86 75 107 19 86 7 55 19 24Z', 1) +
        t(75, 28, 8.5, 'ARRIVED', 'letter-spacing="1.500"') +
        L('M18 34H132M18 64H132', 1.2) +
        o.date(75, 54, 16) +
        (k.includes('leaf')
          ? `<path stroke="none" transform="translate(113 65) scale(.75)" d="M10 0 12 4 15 3 14 9 17 6 18 8 21 8 19 12 20 13 14 17 14.500 19 10.500 18.500V23H9.500V18.500L5.500 19 6 17 0 13 1 12 -1 8 2 8 3 6 6 9 5 3 8 4Z"/>`
          : '') +
        fit(75, 77, 12, n, 76) +
        t(75, 89, 8, [p, o.cnt].filter(Boolean).join(' · '))
      );
    },
    us([, n, p], o) {
      return (
        `<circle cx="75" cy="55" r="51" fill="none" stroke-width="2" stroke-dasharray="5 1.500"/><circle cx="75" cy="55" r="36" fill="none" stroke-width="1"/>` +
        arc(75, 55, 40.5, 40.5, 7.6, n, 1) +
        arc(75, 55, 47, 47, 7.6, p, 0) +
        star(31, 58, 4.5) +
        star(119, 58, 4.5) +
        t(75, 40, 9.5, 'ADMITTED') +
        o.date(75, 56, 11.5) +
        (o.cnt && R(53, 62, 44, 14, 0, 1.2) + t(75, 72.5, 9, o.cnt))
      );
    },
    uk([, n, p], o) {
      return (
        R(8, 9, 134, 92, 9, 3.6) +
        R(14, 15, 122, 80, 5, 1) +
        fit(75, 33, 11, n, 104) +
        star(41, 45, 4.5) +
        t(75, 49, 10.5, '(6015)') +
        star(109, 45, 4.5) +
        o.date(75, 69, 16) +
        t(75, 86, 10, [p, o.cnt].filter(Boolean).join(' · '))
      );
    },
    sticker([, n, p, k], o) {
      const [a, b, c] = k.split('|');
      let q = '';
      const s = n.charCodeAt(1);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 9; j++) if ((i * 7 + j * 13 + i * j * s + s) % 5 < 2) q += `M${108 + i * 3} ${66 + j * 3}h2.600v2.600h-2.600z`;
      return (
        R(8, 6, 134, 98, 3, 1.8) +
        `<rect x="8" y="6" width="134" height="27" rx="3" stroke="none" opacity=".16"/>` +
        t(16, 19, 12, n, 'text-anchor="start"') +
        t(134, 19, 11, a, 'text-anchor="end"') +
        t(16, 29, 7.5, b, 'text-anchor="start" letter-spacing=".5"') +
        L('M8 33H142', 1.2) +
        t(16, 46, 7, 'DATE', 'text-anchor="start"') +
        o.date(16, 61, 14.5, 'start') +
        t(16, 79, 10.5, p + ' ' + c, 'text-anchor="start"') +
        t(16, 94, 9.5, o.cnt, 'text-anchor="start"') +
        `<path stroke="none" d="${q}"/>`
      );
    },
    open([, n, p, k], o) {
      return (
        L('M10 14H62M88 14H140M10 98H140', 1.4) +
        star(75, 14, 5) +
        t(75, 34, 9, p) +
        veh(k, 10, 48, 0.75) +
        o.date(90, 61, 16.5) +
        t(75, 86, 20, n, 'letter-spacing="2"') +
        t(130, 46, 8, o.cnt)
      );
    },
    rect([, n, p, k = ''], o) {
      const h = (x) => k.split(' ').includes(x),
        v = k.match(/side:(\S+)/)?.[1],
        rg = k.match(/ring:(\S+)/)?.[1],
        r = h('round') ? 9 : 1,
        dg = h('digits'),
        x0 = v ? 22 : 10,
        cx = v ? 80 : 75,
        w = (v ? 108 : 122) - (h('sun') || h('burst') || h('spiral') || h('tree') || rg ? 26 : 0),
        tx = cx + (h('sun') || h('burst') || h('spiral') || h('tree') || rg ? 13 : 0);
      let s = R(6, 8, 138, 94, r, h('fine') ? 1.4 : 2.6) + (h('fine') ? R(10, 12, 130, 86, r, 1.4) : '');
      if (dg) s += digits(12, 138, 16, 99, n) + R(12, 19, 126, 73, 0, 0.8);
      if (h('stars')) s += star(17, 19, 4.5) + star(133, 19, 4.5) + star(17, 91, 4.5) + star(133, 91, 4.5);
      if (h('corners')) s += L('M6 24 22 8M128 8 144 24M144 86 128 102M22 102 6 86', 1.6);
      if (h('rings'))
        s +=
          `<g fill="none" stroke-width="1.200"><circle cx="24" cy="54" r="8"/><circle cx="126" cy="54" r="8"/></g>` +
          t(24, 57, 7, 'B6') +
          t(126, 57, 7, '58');
      if (v)
        s +=
          L('M21 8V102', 1) +
          `<text transform="translate(16.500 55) rotate(-90)" font-size="8.500" ${v.length > 5 ? 'textLength="76" lengthAdjust="spacing"' : 'letter-spacing="2"'}>${X(v)}</text>`;
      if (rg)
        s +=
          `<circle cx="24" cy="26" r="11" fill="none" stroke-width="2.200" stroke-linecap="round" stroke-dasharray=".1 5.660"/>` +
          t(24, 29.5, 9.5, rg);
      if (h('sun') || h('burst'))
        s += `<g fill="none" stroke-width="1.300" transform="translate(${v ? 36 : 25} 28)">${Array.from({ length: h('sun') ? 12 : 20 }, (_, i) => `<path d="M0 -${h('sun') ? 7 : 4.5}V-11" transform="rotate(${i * (h('sun') ? 30 : 18)})"/>`).join('')}<circle r="${h('sun') ? 5 : 3}"/></g>`;
      if (h('spiral')) s += L(`M${v ? 36 : 25} 27q3 -2 3 2t-6 3 -5 -8 9 -6 9 9 -11 9`, 1.8);
      if (h('tree')) s += `<path stroke="none" d="M25 15 33 23H28L36 30H29L38 37H12L21 30H14L22 23H17Z"/>`;
      const top = dg ? 33 : 30;
      s += h('banner')
        ? `<rect x="${tx - w / 2 + 4}" y="${top - 12}" width="${w - 8}" height="16.500" rx="2" stroke="none"/>` +
          fit(tx, top, 11, n, w - 16, 'fill="var(--paper)" stroke="none"')
        : fit(tx, top, /^[\x00-\x7fÀ-ɏ ·’‘]+$/.test(n) ? 12.5 : 14, n, w - 6);
      const bw = h('rings') ? 72 : v ? 96 : 104;
      if (h('box')) s += R(cx - bw / 2, 41, bw, 25, 0, 1.4);
      if (h('arrows')) s += L(`M${x0 + 4} 54H${x0 + 12}M${x0 + 8.5} 50.500 ${x0 + 12.5} 54 ${x0 + 8.5} 57.500`, 1.6);
      if (h('train')) s += veh('train', 14, 74, 0.6);
      return (
        s +
        o.date(cx + (h('arrows') && !h('box') ? 6 : 0), 60, h('rings') ? 13 : 16.5) +
        fit(cx, 79, 10.5, p, h('stars') || h('train') ? 84 : 108) +
        t(cx, dg ? 89 : 92, 9, o.cnt)
      );
    },
    post: ([, n], o) => Prov(n, en() ? txt(n) : n, o, t, fit, en()),
  };
  const when = (d, n, k) => {
    if (!d) return '· · ·';
    const [y, m, a] = [d.slice(0, 4), d.slice(5, 7), d.slice(8)];
    if (k === 'cn' || k === 'post' || k === 'sticker') return k === 'post' ? `${y}.${m}.${a}` : `${y}-${m}-${a}`;
    if (k.startsWith('eu')) return `${a}.${m}.${y.slice(2)}`;
    return `${a} ${n === '巴西' ? POR[m - 1] : SPA.has(n) ? (m == 9 && !SET.has(n) ? 'SEP' : MES[m - 1]) : MON[m - 1]} ${y}`;
  };
  // n country or province, c books, d date it was first lit up, prov whether it is a province
  const svg = (n, c, d, prov, i = 0) => {
    const def = prov
      ? ['post', n]
      : DEF[n] || (GEN[continent(n)] ? [...GEN[continent(n)].slice(0, 1), ...GEN[continent(n)].slice(1)] : ['circle', 'WORLD', '世界']);
    const own = prov || DEF[n],
      k = def[0],
      o = {
        cnt: own ? (c ? of('几本', c) : '') : [txt(n), c && of('几本', c)].filter(Boolean).join(' '),
        long: !own,
        date: (x, y, s, a) => {
          const v = when(d, n, k),
            w = WIDE[k] || 92;
          return `<text class="dt" x="${x}" y="${y}" font-size="${s}"${a ? ` text-anchor="${a}"` : ''}${v.length * 0.6 * s > w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ''}>${v}</text>`;
        },
      };
    return `<svg viewBox="0 0 150 110" class="st" style="--k:${ink(prov ? '中国' : n)};--r:${[-3, 2, -1.5, 3.5, -2.5, 1.5, -4, 2.5][(i + n.charCodeAt(0)) % 8]}deg" aria-hidden="true"><g text-anchor="middle">${E[k](def, o)}</g></svg>`;
  };
  return { svg, ink, continent, INK, own: Object.keys(DEF), has: (n) => !!DEF[n] };
})();
