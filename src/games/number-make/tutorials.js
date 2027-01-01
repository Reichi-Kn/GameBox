// The practice steps use the same tokens and evaluator as the real puzzle.
export const TUTORIALS={
  '√':{title:'ルート（平方根）',symbol:'√',example:'√9 ＝ 3',description:'2乗するとその数になる、0以上の数を求めるよ。例えば3×3＝9だから、√9＝3。',sequence:['√',9],choices:['√',9,4],steps:['まず「√」を押そう。','次に数字の「9」を押そう。'],success:'9のルートは3！'},
  '²':{title:'2乗',symbol:'x²',example:'4² ＝ 16',description:'同じ数を2回掛ける記号。数字のあとに押すだけで使えるよ。',sequence:[4,'²'],choices:[4,2,'²'],steps:['まず数字の「4」を押そう。','次に「x²」を押そう。'],success:'4×4＝16！'},
  '!':{title:'階乗',symbol:'!',example:'4! ＝ 24',description:'1からその数までの整数をすべて掛ける記号。4!は4×3×2×1。数字のあとに押そう。',sequence:[4,'!'],choices:[4,3,'!'],steps:['まず数字の「4」を押そう。','次に「!」を押そう。'],success:'4×3×2×1＝24！'},
  '^':{title:'累乗（任意の指数）',symbol:'xʸ',example:'2³ ＝ 8',description:'底の数を、指数の回数だけ掛け合わせる記号。2³は2×2×2。底・xʸ・指数の順に押そう。指数の数字も1枚使うよ。',sequence:[2,'^',3],choices:[2,3,'^'],steps:['まず底の数字「2」を押そう。','次に「xʸ」を押そう。','最後に指数の数字「3」を押そう。'],success:'2×2×2＝8！'},
};
export const BASIC_SYMBOLS=[
 {tokens:['＋'],symbol:'＋',name:'足し算',example:'3 ＋ 4 ＝ 7',description:'2つの数を足す。'},
 {tokens:['−'],symbol:'−',name:'引き算',example:'7 − 3 ＝ 4',description:'左の数から右の数を引く。'},
 {tokens:['×'],symbol:'×',name:'掛け算',example:'3 × 4 ＝ 12',description:'2つの数を掛ける。'},
 {tokens:['÷'],symbol:'÷',name:'割り算',example:'8 ÷ 2 ＝ 4',description:'左の数を右の数で割る。0では割れないよ。'},
 {tokens:['(',')'],symbol:'( )',name:'括弧',example:'(2 ＋ 3) × 4 ＝ 20',description:'括弧の中を先に計算する。'},
];
export const keyLabel=op=>op==='^'?'xʸ':op==='²'?'x²':String(op);
