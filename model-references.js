// The gallery alone loads these references. A Sketchfab viewer is mounted only on request.
const official = id => 'https://gundam-official.com/mecha/' + id;
const figure = id => 'https://tamashiiweb.com/item/' + id + '/';
const kit = (line, id, page) => 'https://www.dalong.net/reviews/' + line + '/' + id + '/' + id + page + '.htm';
const classic = id => kit('old', id, '_e');
const blender = name => 'https://github.com/kxkx5150/Blender-Projects/blob/509d09c267dd7562969f619fe2efd50533c1b53d/MS/' + name + '.blend';

export const modelReferences = {
  'guncannon': {design: official('lqncfgpee52rnn2ma40fcux1'), kit: kit('hg', 'h190', '_p'), model: 'd4d9c00cb2db41e7a02e62a11b206dd5', artist: 'Kanin Pungeen'},
  'zaku-i': {design: official('jk3atzp9k8v2ej2dlx8hy75t'), kit: kit('hg', 'h64', '_p_e'), model: '59ce6dd6812d4688983a7fdb1bdee226', artist: 'JUSTGAME'},
  'gouf': {design: official('gf9no0l2pu8o2cktsufm68om'), kit: kit('hg', 'h196', '_p'), source: blender('gouf'), model: '11793c46ed2d4b8b86071be5cd0346be', artist: 'Pamms'},
  'gogg': {design: official('u37w8p6t04q48695v2ycud3u'), kit: kit('hg', 'h08', '_p_e'), model: '3170763a75ef46999e63e7127b598182', artist: 'zakk628'},
  'acguy': {design: official('s6contc5y3we138fsefhrsek'), kit: kit('hg', 'h78', '_p_e'), model: '9dec0ae9c174437abd4afd4b68635729', artist: 'JUSTGAME'},
  'zgok': {design: official('l0e1netz2f3sjldwchvjeaq8'), kit: figure(11674), source: blender('char_zgok')},
  'char-zgok': {design: official('bvhchjdxisomc18svnsta48a'), kit: figure(11416), source: blender('char_zgok')},
  'gyan': {design: official('tl1l13jnoi8duqaah9gnh8cv'), kit: figure(12529)},
  'gelgoog': {design: official('i754utp3hym9u0u3avoyguru'), kit: figure(12316), model: '1a7a5c8da3024615a0a5a02c54af22db', artist: 'One Year War Mod'},
  'char-gelgoog': {design: official('w3vpm93de23dt34zcvb3ifhd'), kit: figure(12495), model: '26eab19b2e66469882deb2c96450f541', artist: 'One Year War Mod'},
  'adzam': {design: official('zg87fy0tjjxouzoqjvkolb9f'), kit: classic('f64'), study: 'https://bowlroll.net/file/7457'},
  'grabro': {design: official('wqgawr27grt2ijf0ckx4dqg5'), kit: classic('f62')},
  'bigro': {design: official('ylpj782ju5scx8yz05shpfma'), kit: classic('f61'), model: 'a0241a6c33354588869336ddebbf6b7a', artist: 'Medicman'},
  'zakrello': {design: official('pml1thytevhazlmtis7pj45a'), kit: classic('f65'), study: 'https://cults3d.com/en/3d-model/game/ma-04x-zakrello'},
  'big-zam': {design: official('wqehmdbwwk48ccx1xg1i732l'), kit: classic('f60'), model: '20113480dca5460582bf45f4b37fc7ac', artist: 'One Year War Mod'},
  'brau-bro': {design: official('wpndjte8lmzdmb70bp8oij1h'), kit: classic('f66'), study: 'https://bowlroll.net/file/9963'},
  'zeong': {design: official('els0rdr0q65zxjw1305i7z53'), kit: kit('rg', 'rg34', '_p'), source: blender('char_ziong')}
};
