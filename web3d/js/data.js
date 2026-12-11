// 와인코리아 Web 3D — content data
// Sources: winekorea.kr (checked 2026-12-09) + 와인코리아-Web3D-제작기획서.pdf (AAM, 2026.12.09)
// Values marked `tbd: true` come from the plan's "현장 확인 필요" list and must be confirmed on site.

export const COMPANY = {
  name: '와인코리아(주) 농업회사법인',
  brand: '샤토마니 Château Mani',
  tagline: '우리 토양이 빚은, 우리의 와인',
  ceo: '윤태림',
  address: '충북 영동군 영동읍 영동황간로 662',
  tel: '1544-6498',
  tel2: '043-744-3211',
  email: 'winekor@hanmail.net',
  hours: '화–토 09:00–18:00',
  site: 'https://winekorea.kr/main/main.html',
  facts: [
    { k: '17,500㎡', v: '부지 면적' },
    { k: '200m', v: 'U자형 지하 토굴 · 1,200㎡' },
    { k: '13℃', v: '토굴 상온 유지' },
    { k: '1996', v: '설립 · 영동 포도농민 300여 명 주주' },
  ],
};

export const CONCEPTS = [
  {
    id: 1, key: 'main', short: '본관·체험동', title: '건물동 1 · 본관·체험동', sub: '웰니스 · 와인 복합관',
    desc: '건물 안 4개 존을 이어서 이동합니다. 상담 → 족욕 → 토굴 → 갤러리.',
    color: '#8c1d3f',
    zones: [
      { id: 'cafe', name: '해독·미팅 상담카페', line: '효소·미네랄 상담과 미팅 (테이블 좌석 뷰)', photo: 'restaurant' },
      { id: 'footbath', name: '와인 족욕체험장', line: '포도 덩굴 아래 따뜻한 와인 족욕 · 7,000원 · 7세 이하 무료', photo: 'footbath' },
      { id: 'cellar', name: '200m 오크통 토굴', line: 'U자형 지하 토굴 1,200㎡ · 상온 13℃ · 오크통 100여 개 · 병입와인 5만여 병', photo: 'tunnel' },
      { id: 'gallery', name: '와인갤러리', line: '샤토마니 전시·시음 · 대표이사님 축배 영상 스크린', photo: 'gallery' },
    ],
    chips: ['투어 7,000원', '족욕 7,000원', '상담 예약'],
    booking: 'tour',
  },
  {
    id: 2, key: 'stay', short: '스테이·힐링', title: '건물동 2 · 스테이·힐링동', sub: '숙박동 · 사우나',
    desc: '객실 타입별 뷰(침실·거실)를 전환하며 머무는 공간을 보고, 사우나로 힐링 동선을 닫습니다.',
    color: '#5b3a70',
    zones: [
      { id: 'room', name: '객실', line: '침실 · 거실 뷰 전환' },
      { id: 'sauna', name: '사우나', line: '힐링 공간 · 운영 시간은 현장 확인 후 반영' },
    ],
    chips: ['객실 뷰', '숙박 예약', 'CEO 30,000원'],
    booking: 'stay',
  },
  {
    id: 3, key: 'academy', short: '아카데미', title: '건물동 3 · 아카데미동', sub: '강의장 3실',
    desc: '대형 1실 + 중형 1실 + 소형 1실. 인원을 넣으면 좌석 배치가 강의식·극장식·그룹식으로 바뀝니다.',
    color: '#7a5a2b',
    zones: [{ id: 'hall', name: '강의장', line: '대·중·소 3실 · 좌석 배치 전환' }],
    chips: ['좌석 배치 전환', '대관 문의'],
    booking: 'hall',
  },
  {
    id: 4, key: 'garden', short: '정원·포도밭', title: '야외 공간 · 야외정원·포도밭', sub: '정원 · 포도밭 · 예식 · 레스토랑',
    desc: '테이블이 놓인 정원(테이블을 누르면 모임·다과 뷰)과 계절별 포도밭(8월 포도따기 6,000원).',
    color: '#3f6b2a',
    zones: [
      { id: 'garden', name: '야외정원', line: '테이블을 눌러 모임·다과 뷰 보기' },
      { id: 'vineyard', name: '포도밭', line: '계절 바꾸기 · 8월 포도따기 체험' },
    ],
    chips: ['단체 모임', '포도따기'],
    booking: 'grape',
  },
  {
    id: 5, key: 'train', short: '기차투어', title: '이동 · 체험 · 기차투어', sub: '국악와인열차',
    desc: '국악와인열차 노선도 → 기차 출발 → 와이너리 도착. 열차 연계 패키지 예약으로 이어집니다.',
    color: '#a3195b',
    zones: [{ id: 'route', name: '노선도 · 출발', line: '서울역 → 영동역 → 와이너리' }],
    chips: ['노선도', '출발 애니', '열차 예약'],
    booking: 'train',
  },
];

// Experience products (winekorea.kr/wine/wine_010100.html, wine_050100.html)
export const PROGRAMS = [
  { id: 'tour', name: '와이너리 가이드 투어', price: 7000, unit: '1인', rule: '10인 이상 · 사전 예약 필수 · 10–17시 · 약 30분', min: 10, route: '와인갤러리 → 와인개인셀러 → 와인상품 안내 → 오크통 저장고', concept: 1 },
  { id: 'footbath', name: '와인 족욕 체험', price: 7000, unit: '1인', rule: '인원 상관없이 · 7세 이하 무료 · 10–17시 · 약 20분', min: 1, concept: 1 },
  { id: 'tasting', name: '와인 시음잔', price: 7000, unit: '1개', rule: '전통 시음잔 구매 후 자유 시음 · 9–17시', min: 1, concept: 1 },
  { id: 'ceo', name: 'CEO 특별 패키지', price: 30000, unit: '1인', rule: '30인 이상 · 강의 60분 → 투어 30분 → 족욕·시음 30분 (약 2시간)', min: 30, concept: 3 },
  { id: 'vinchaud', name: '뱅쇼 만들기 체험', price: 35000, unit: '1인', rule: '40–50분', min: 1, concept: 1 },
  { id: 'soap', name: '천연비누 만들기', price: 5000, unit: '1인', rule: '사전 예약 후 진행', min: 1, concept: 1 },
  { id: 'febreze', name: '향균 패브리즈 만들기', price: 10000, unit: '1인', rule: '100ml 증정 · 사전 예약', min: 1, concept: 1 },
  { id: 'grape', name: '포도따기 체험', price: 6000, unit: '1인', rule: '매년 8월 · 1인 2kg 박스 증정', min: 1, concept: 4 },
  { id: 'wedding', name: '와이너리 예식', price: 0, unit: '대관', rule: '야외·실내 선택 · 레스토랑 피로연 가능 · 대관료 무료', min: 1, concept: 4 },
];

export const RESTAURANT = [
  ['삼겹살(150g)', 15000], ['삼겹살 + 글라스 와인 1잔', 20000], ['훈제 오리구이(150g)', 15000],
  ['훈제 오리 + 글라스 와인 1잔', 20000], ['돈까스', 12000], ['김치찌개', 10000], ['동태탕', 10000],
  ['육개장', 13000], ['갈비탕', 13000],
];

// Château Mani wines (winekorea.kr/buy/buy_010100.html)
export const WINES = [
  { id: 'dry_red', name: '샤토마니 드라이레드', spec: '750ml · Alc.13%', price: 30000, glass: '#2a0710', cap: '#b3122a', label: '#c8202e', kind: '레드 · 드라이',
    note: '영동 캠벨얼리로 빚어 우리 입맛에 맞춘 정통 드라이 레드.', code: '1532333035' },
  { id: 'sweet_red', name: '샤토마니 스위트레드', spec: '750ml · Alc.12%', price: 25000, glass: '#22060c', cap: '#1a1a1a', label: '#e0456f', kind: '레드 · 스위트',
    note: '하트 라벨의 스위트 레드. 부드럽고 달콤한 첫 와인으로 좋아요.', code: '1534241829' },
  { id: 'white', name: '샤토마니 화이트', spec: '750ml · Alc.13%', price: null, glass: '#4f5a1c', cap: '#1d4fbf', label: '#f2f2ea', kind: '화이트 · 드라이',
    note: '머스캣 포도의 상큼한 향과 드라이한 맛.', code: null },
  { id: 'icewine', name: '샤토마니 아이스와인', spec: '500ml · Alc.12%', price: null, glass: '#e8b560', cap: '#f0d9a8', label: '#1b2a6b', kind: '아이스와인', slim: true,
    note: '2016년 개발·출시. 진한 단맛의 디저트 와인.', code: null },
  { id: 'rodem_bridge', name: '샤토마니 로뎀브릿지 스위트레드', spec: '750ml · Alc.12%', price: 200000, glass: '#1a0508', cap: '#9a9a9a', label: '#e8566b', kind: '레드 · 프리미엄',
    note: '샤토마니의 프리미엄 스위트 레드.', code: '1743999521' },
  { id: 'dan_premium', name: '샤토마니 단(丹) 프리미엄', spec: '복분자와인 · 750ml · Alc.12%', price: 50000, glass: '#120406', cap: '#121212', label: '#1a1a1a', kind: '복분자', offline: true,
    note: '2005년 첫 출시한 복분자와인 “丹”의 프리미엄. 본사 현장 구매 전용.', code: '1781676558' },
  { id: 'yuvino', name: '샤토마니 유비노 유자와인', spec: '500ml · Alc.5%', price: 20000, glass: '#efe6b8', cap: '#5a2a9a', label: '#ffffff', kind: '유자', offline: true,
    note: '유자 향이 산뜻한 저도수 와인. 본사 현장 구매 전용.', code: '1781675137' },
  { id: 'nouveau', name: '샤토마니 누보', spec: '햇와인', price: null, glass: '#160b2a', cap: '#2346c8', label: '#6a3fc8', kind: '누보',
    note: '그해 수확한 포도로 빚는 한국형 누보 와인.', code: null },
];

export const SETS = [
  { name: '샤토1호', what: '드라이레드 + 드라이화이트', price: 60000 },
  { name: '샤토2호', what: '스위트레드 + 스위트레드', price: 55000 },
  { name: '샤토3호', what: '스위트레드 + 드라이화이트', price: 55000 },
  { name: '샤토4호', what: '드라이레드 + 스위트레드', price: 60000 },
];

// 국악와인열차 (winekorea.kr/wine/wine_020100.html)
export const TRAIN = {
  stops: ['서울', '영등포', '수원', '평택', '대전', '영동'],
  day: [
    { t: '08:30', place: '서울역', what: '국악와인열차 출발 (3층 대합실 집결 08:00)' },
    { t: '10:40', place: '영동역', what: '도착 · 연계버스로 와이너리 이동' },
    { t: '11:00', place: '와인코리아', what: '와이너리 자유 관광 · 와인족욕 · 중식(와인, 오리로스 정식)' },
    { t: '12:30', place: '난계국악체험촌', what: '국악 체험 · 세계 최대의 북 “천고”' },
    { t: '15:00', place: '옥계폭포', what: '절벽 사이로 흐르는 옥계폭포 관광' },
    { t: '17:40', place: '영동역', what: '국악와인열차로 서울역 귀환' },
  ],
  cars: [
    { n: '1호차', name: '가족·연인 개별룸', line: '2·4·6인실 · 총 50석', photo: 'train_room' },
    { n: '2·3·5·6호차', name: '이벤트칸', line: '테이블석 · 중앙무대', photo: 'train_event' },
    { n: '4호차', name: '카페칸 · 와인바', line: '중앙 와인바에서 영동 와인 구매', photo: 'train' },
  ],
};

// Academy — capacities are placeholders until confirmed on site (기획서 10번)
export const HALLS = [
  { id: 'L', name: '대형 강의장', cap: 120, tbd: true },
  { id: 'M', name: '중형 강의장', cap: 60, tbd: true },
  { id: 'S', name: '소형 강의장', cap: 24, tbd: true },
];

// Voice guide scripts — calm guide, short sentences (기획서 08 트랙 A)
// Real MP3s go to assets/audio/intro.mp3, concept1.mp3 ... concept5.mp3. Until then the browser reads these aloud.
export const VOICE = {
  intro: [
    '안녕하세요. 와인코리아에 오신 걸 환영해요.',
    '충북 영동, 샤토마니 와이너리입니다.',
    '부지 전체를 한눈에 보고 있어요.',
    '번호 핀이나 아래 탭을 눌러 보세요.',
    '본관, 스테이, 아카데미, 정원, 기차까지.',
    '마음에 드는 곳은 바로 예약하실 수 있어요.',
  ],
  1: ['여기는 본관, 체험동이에요.', '상담카페에서 족욕장으로 이어집니다.', '200미터 토굴엔 오크통이 잠들어 있어요.', '투어와 족욕은 각각 7천 원이에요.'],
  2: ['스테이, 힐링동입니다.', '침실과 거실 뷰를 바꿔 보세요.', '사우나로 하루를 마무리해요.', '숙박과 패키지는 예약 서랍에서요.'],
  3: ['아카데미동, 강의장 세 곳이에요.', '인원을 넣으면 좌석이 바뀝니다.', '강의식, 극장식, 그룹식 중 고르세요.', 'CEO 패키지는 1인 3만 원이에요.'],
  4: ['야외정원과 포도밭이에요.', '테이블을 누르면 모임 뷰가 열려요.', '8월엔 포도따기 체험이 있어요.', '1인 6천 원, 2킬로 박스를 드려요.'],
  5: ['국악와인열차를 타고 와 볼까요.', '서울역에서 아침에 출발해요.', '영동역에 내려 와이너리로 옵니다.', '열차 패키지도 바로 예약하세요.'],
};

// Timed captions for recorded audio clips ([startSeconds, text])
export const VOICE_TIMED = {
  'wine-story': [
    [0, '엄선된 포도, 완전 자연 발효.'],
    [3, '최상급 와인 생산의 필수 조건, 최상급 포도의 사용.'],
    [7.5, '와인은 기후, 토양, 포도 품종, 양조 비법에 따라 그 맛과 향이 달라집니다.'],
    [14.5, '그래서 와인을 수천 가지 맛을 가진 마법의 술이라고도 합니다.'],
    [20, '샤토마니의 원료가 되는 영동 포도는 추풍령, 민주지산, 덕유산, 마니산 등'],
    [26.5, '고산 분지형 산악 지대에서 주로 재배되어'],
    [30, '포도 수확기에는 강우량이 적고 낮에는 일조량이 많으며,'],
    [34.5, '밤낮의 일교차가 10℃ 이상이 되는 등 포도 숙성에 최적의 조건을 갖고 있어'],
    [40.5, '전국 최고의 고당도 포도입니다.'],
    [44.5, '고급 와인의 양조에 필수 불가결한 양질의 포도주 원료로서 전혀 손색이 없어'],
    [50.5, '고품격 와인 샤토마니의 탄생을 가능케 합니다.'],
  ],
};

export const PHOTO_CAPTIONS = {
  main_front: '본관 정면 · 담쟁이로 덮인 샤토',
  main_panorama2: '샤토마니 본관 전경',
  footbath: '와인 족욕체험장',
  tunnel: '오크통 저장고',
  gallery: '와인갤러리',
  wedding: '와이너리 예식',
  restaurant: '포도 덩굴 레스토랑',
  grapes: '포도따기 체험',
  soap: '천연비누 · 패브리즈 만들기',
  tasting: '전통 시음잔',
  train: '국악와인열차',
  train_room: '1호차 개별룸',
  train_event: '이벤트칸',
};

