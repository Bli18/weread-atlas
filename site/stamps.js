// Stamps. Shapes, layout and wording are redrawn after real entry stamps, not copies of them. A country without its own uses its continent's; provinces get a postmark.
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
        R(53, 62, 44, 14, 0, 1.2) +
        t(75, 72.5, 9, o.cnt)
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
    post([, n], o) {
      return (
        `<circle cx="55" cy="55" r="48" fill="none" stroke-width="2.200"/>` +
        (en() ? fit(55, 33, 13, txt(n), 72, 'class="se"') : t(55, 34, [...n].length > 2 ? 17 : 20, n, 'class="se" letter-spacing="1"')) +
        L('M9 42.500H101M9 67.500H101', 1.4) +
        o.date(55, 60, 14) +
        t(55, 85, 12, o.cnt) +
        `<g opacity=".8">${[34, 45, 56, 67, 78].map((y) => L(`M${y > 40 && y < 70 ? 106 : 102} ${y}q6 -5 12 0t12 0 12 0`, 1.5)).join('')}</g>`
      );
    },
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
