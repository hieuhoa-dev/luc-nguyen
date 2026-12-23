// Toàn bộ chỉ số và lời thoại. Muốn cân bằng lại game thì sửa ở đây.
export const ARENA = 13;
export const INK = '#1f1a17', PAPER = '#f6eedb', RED = '#d23a22';

// body: màu thân, in: màu lớp trong, field/deep: màu sân, bg: nền trời
export const EL = {
  none:  { name: 'Vô hệ', shape: 'drop',     body: '#2b2522', in: '#f6eedb', field: '#e8dcc0', deep: '#cbbb96', bg: '#f1e8d2' },
  thuy:  { name: 'Thủy',  shape: 'circle',   body: '#cfe7e6', in: '#24587a', field: '#2f7596', deep: '#215a78', bg: '#e9e2c9' },
  hoa:   { name: 'Hỏa',   shape: 'star',     body: '#f3b42f', in: '#cf3b20', field: '#c9472c', deep: '#a53220', bg: '#f3cf86' },
  moc:   { name: 'Mộc',   shape: 'hex',      body: '#9cc05a', in: '#28573a', field: '#4f8752', deep: '#386a40', bg: '#eee6b8' },
  tho:   { name: 'Thổ',   shape: 'square',   body: '#8c4a2b', in: '#e9b85a', field: '#d59a3e', deep: '#b57a28', bg: '#f2ddb0' },
  loi:   { name: 'Lôi',   shape: 'tri',      body: '#f7d23c', in: '#5c3b78', field: '#664486', deep: '#4c2f68', bg: '#d9c7d6' },
  phong: { name: 'Phong', shape: 'crescent', body: '#f3f6ec', in: '#3f8f86', field: '#8cc3b4', deep: '#69a698', bg: '#f0ead0' },
  void:  { name: 'Vô',    shape: 'circle',   body: '#1f1a17', in: '#d23a22', field: '#f4ecda', deep: '#ddd2ba', bg: '#fbf6ea' },
};
export const ORDER = ['thuy', 'hoa', 'moc', 'tho', 'loi', 'phong'];
export const FORMS = ['none', ...ORDER];
// Thủy > Hỏa > Mộc > Thổ > Lôi > Phong > Thủy
export const BEATS = { thuy: 'hoa', hoa: 'moc', moc: 'tho', tho: 'loi', loi: 'phong', phong: 'thuy' };
export const mult = (from, to) => BEATS[from] === to ? 1.5 : BEATS[to] === from ? .75 : 1;

export const DIFF = {
  ke:  { name: 'Kể chuyện', hint: 'Boss đánh nhẹ hơn, hợp để theo dõi cốt truyện', dmg: .7, hp: .85 },
  thu: { name: 'Thử thách', hint: 'Sát thương đầy đủ, phải đọc đòn mà né', dmg: 1.35, hp: 1.1 },
};

export const PLAYER = { hp: 100, hpPerWin: 10, speed: 8.2, r: .55, dashSpeed: 25, dashTime: .2, dashCd: .75, rage: 100 };

// hit: 3 nhát đánh thường; gap: nghỉ giữa hai nhát; shot: đánh tầm xa
export const KIT = {
  none:  { hit: [9, 9, 17],  gap: .30, reach: 3.0, cd: 5,   s: 'Đâm Mực',       u: 'Nét Đầu Tiên' },
  thuy:  { hit: [9, 9, 18],  gap: .31, reach: 3.5, cd: 8,   s: 'Sóng Lành',     u: 'Đại Triều' },
  hoa:   { hit: [10, 10, 22],gap: .33, reach: 3.0, cd: 6,   s: 'Vệt Lửa',       u: 'Sao Sa' },
  moc:   { hit: [7, 7, 13],  gap: .30, reach: 11, shot: 'hex', cd: 8, s: 'Rễ Trói', u: 'Rừng Trỗi Dậy' },
  tho:   { hit: [15, 15, 28],gap: .46, reach: 3.1, cd: 7,   s: 'Khiên Phản',    u: 'Núi Đè' },
  loi:   { hit: [7, 7, 15],  gap: .22, reach: 3.0, cd: 5,   s: 'Chớp Bước',     u: 'Cửu Lôi' },
  phong: { hit: [7, 7, 14],  gap: .28, reach: 9, shot: 'crescent', cd: 7, s: 'Lốc Gom', u: 'Trăng Cuồng' },
};
export const SKILL_TEXT = {
  none: 'Lao xuyên qua địch, để lại một nét mực gây sát thương.',
  thuy: 'Đẩy sóng quanh mình, xóa đạn địch và hồi máu.',
  hoa: 'Lao tới, để lại vệt lửa đốt địch.',
  moc: 'Rễ trói boss đứng yên và đâm nhiều lần.',
  tho: 'Dựng khiên chặn đòn; nếu đỡ trúng thì phản lại rất mạnh.',
  loi: 'Dịch chuyển tới sau lưng địch và giật sét.',
  phong: 'Tạo lốc cuốn sạch đạn địch và cắt liên tục.',
};

export const BOSS = {
  thuy: { name: 'Triều Mẫu', land: 'Bến Vòng', hp: 1200, r: 1.9 },
  hoa:  { name: 'Lò Tổ', land: 'Lò Năm Cánh', hp: 1750, r: 1.9 },
  moc:  { name: 'Rễ Già', land: 'Rừng Tổ Ong', hp: 1800, r: 2 },
  tho:  { name: 'Trấn Sơn', land: 'Bãi Vuông', hp: 1350, r: 1.9 },
  loi:  { name: 'Tam Lôi', land: 'Đỉnh Ba Góc', hp: 2050, r: 1.8 },
  phong:{ name: 'Vô Phong', land: 'Đèo Trăng Khuyết', hp: 2150, r: 1.9 },
  void: { name: 'Điểm Không', land: 'Trang Giấy Trắng', hp: 3700, r: 2 },
};

// Người nói: 'k' người kể, 'c' Chấm, 'b' boss (bị ám), 'g' boss (đã tỉnh)
export const PROLOGUE = [
  { art: 'world', t: 'Ngày xưa có một bức tranh sống. Người thợ khắc sáu hình, và sáu hình giữ cho thế gian có màu.' },
  { art: 'fade', t: 'Rồi một đêm, từ giữa trang giấy, một Điểm Không loang ra. Nó chạm vào đâu, nơi ấy mất nét.' },
  { art: 'possess', t: 'Sáu hộ vệ ra ngăn nó. Cả sáu đều bị mực đen thấm vào người, quên mất mình canh giữ điều gì.' },
  { art: 'dot', t: 'Ở góc giấy còn sót một giọt mực rơi khỏi bút. Không ai kịp cho nó một hình. Người ta gọi nó là Chấm.' },
];
export const STORY = {
  thuy: {
    before: [['b', 'Nước lên rồi. Vật gì nhỏ thế kia, một hạt cát à?'], ['c', 'Cháu là Chấm. Cháu đến gọi bà dậy.'], ['b', 'Hạt cát thì phải chìm!']],
    after: [['g', 'Ta… vừa ngủ mê sao? Bến Vòng ngập hết cả.'], ['c', 'Bà có nhớ Điểm Không không ạ?'], ['g', 'Nó không ghét ta. Lúc chạm vào ta, nó run. Như một đứa trẻ sợ lạnh.'], ['g', 'Cầm lấy nước và hình tròn của ta. Nước dập được lửa, hãy đến Lò Năm Cánh.']],
  },
  hoa: {
    before: [['b', 'Lò này nung hai trăm năm chưa tắt! Đứa nào dám mang hơi nước vào đây?'], ['c', 'Ông nóng quá rồi. Để cháu làm nguội cho.'], ['b', 'Ta nung ngươi thành gạch!']],
    after: [['g', 'Hà… mát thật. Lâu lắm rồi ta mới thở được.'], ['g', 'Điểm Không từng đến xin ta nung cho nó một hình. Ta đuổi nó đi, vì nó không có cạnh nào để cầm.'], ['c', 'Ông cũng từng định đuổi cháu.'], ['g', '…Phải. Mang lửa này đi. Rừng Tổ Ong đang mọc rễ kín đường.']],
  },
  moc: {
    before: [['b', 'Suỵt. Sáu cạnh khít sáu cạnh. Ở đây không còn ô nào trống cho ngươi.'], ['c', 'Cháu không xin chỗ. Cháu xin đường.'], ['b', 'Vậy thì làm phân bón cho rễ.']],
    after: [['g', 'Lửa đốt đi phần mục, phần xanh còn lại. Cảm ơn nhóc.'], ['g', 'Tổ ong của ta không có ô cho kẻ khác hình. Điểm Không đã gõ cửa ba lần.'], ['c', 'Rồi nó đi đâu ạ?'], ['g', 'Đến chỗ Trấn Sơn hỏi đường. Rễ của ta tách được đá, cháu mang theo đi.']],
  },
  tho: {
    before: [['b', 'Đứng lại. Đứng thẳng. Góc của ngươi đâu?'], ['c', 'Cháu… mượn được vài góc.'], ['b', 'Mượn thì không tính. Bãi Vuông chỉ nhận góc vuông!']],
    after: [['g', 'Giáp vỡ rồi mới biết mình cứng đầu.'], ['g', 'Ta từng đo Điểm Không. Không dài, không rộng, không cao. Ta ghi vào sổ: không tồn tại.'], ['c', 'Nên nó mới tên là Điểm Không.'], ['g', 'Tên đó do ta đặt. Đất hút được sét. Hãy lên Đỉnh Ba Góc, sửa hộ ta lỗi này.']],
  },
  loi: {
    before: [['b', 'Nhanh! Nhanh! Chậm là chết! Ngươi mang năm mảnh trên người à? Đưa đây!'], ['c', 'Bốn thôi. Mảnh thứ năm là của cậu.'], ['b', 'Hỗn! Đỡ!']],
    after: [['g', 'Thua rồi hả? Nhanh vậy? Hay đấy!'], ['g', 'Tớ thấy hết từ trên đỉnh. Hôm Điểm Không rơi xuống giấy, có hai giọt rơi cùng lúc. Một là nó.'], ['c', 'Còn giọt kia?'], ['g', 'Cậu biết mà. Đi đi, sét xé được gió. Vô Phong đang chắn đèo.']],
  },
  phong: {
    before: [['b', 'Ngươi nghe không? Gió đang đọc tên những thứ đã mất nét.'], ['c', 'Trong đó có tên ông không?'], ['b', 'Có. Và sắp có tên ngươi.']],
    after: [['g', 'Gió lặng rồi. Ta khuyết một nửa, nên hiểu cảm giác thiếu.'], ['g', 'Điểm Không không ăn màu của thế gian. Nó đang thử từng hình một, tìm hình vừa với mình.'], ['c', 'Nó là anh em của cháu.'], ['g', 'Vậy cháu là người duy nhất nó chịu nghe. Nó ở giữa trang giấy. Đi đi.']],
  },
  void: {
    before: [['b', 'Sáu hình. Ngươi có đủ sáu hình.'], ['c', 'Anh cũng rơi từ cùng một cây bút với em.'], ['b', 'Thế sao chúng cho ngươi mà không cho ta?'], ['b', 'Đưa hết đây. Ta mặc thử từng cái một.']],
    after: [['g', 'Không hình nào vừa cả… Ta đã thử hết rồi.'], ['c', 'Em biết. Em cũng chỉ mượn thôi.'], ['g', 'Vậy ngươi định làm gì với ta?']],
  },
};
export const ENDINGS = {
  erase: { name: 'Trang giấy sạch', lines: [
    { art: 'erase', t: 'Chấm thấm giọt mực đen cho đến khi trang giấy trắng tinh. Không một tiếng động.' },
    { art: 'world', t: 'Sáu xứ có màu trở lại. Người ta vẽ Chấm lên cửa mỗi nhà vào ngày Tết.' },
    { art: 'dot', t: 'Chỉ có Chấm biết, giữa bức tranh có một chỗ trống bằng đúng một giọt mực.' }] },
  draw: { name: 'Giọt mực thứ hai', lines: [
    { art: 'gift', t: 'Chấm cầm bút. Lần đầu tiên có người hỏi Điểm Không muốn mình là gì. Nó chọn {shape}.' },
    { art: 'two', t: 'Nét vẽ hơi méo. Điểm Không ngắm mãi rồi cười. Mực đen rút khỏi sáu xứ như nước ròng.' },
    { art: 'worldtwo', t: 'Từ đó bức tranh có tám hình. Hai hình nhỏ nhất hay cãi nhau xem ai rơi xuống trước.' }] },
};
export const SHAPE_NAME = { circle: 'hình tròn', star: 'ngôi sao', hex: 'hình lục giác', square: 'hình vuông', tri: 'hình tam giác', crescent: 'trăng khuyết' };
