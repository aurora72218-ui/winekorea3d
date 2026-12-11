// 16개 전 공간별 포도 요정 도슨트 "마니" 4개국어(한국어 / 영어 / 일본어 / 대만 번체중문) 대본 및 UI 문구
export const MANI_LANGS = [
  { code: 'ko', label: '한국어', flag: '🇰🇷', name: '🍇 요정 도슨트 마니', speak: '🎙️ 음성 설명', stop: '⏹ 설명 멈춤', next: '✨ 다음 팁', wineBtn: '🎙️ 마니 와인 설명 듣기', wineStop: '⏹ 마니 설명 멈춤' },
  { code: 'en', label: 'EN', flag: '🇺🇸', name: '🍇 Fairy Docent Mani', speak: '🎙️ Listen', stop: '⏹ Stop', next: '✨ Tip', wineBtn: '🎙️ Mani Wine Guide', wineStop: '⏹ Stop Mani' },
  { code: 'ja', label: '日本語', flag: '🇯🇵', name: '🍇 妖精ガイド マニ', speak: '🎙️ 音声ガイド', stop: '⏹ 停止', next: '✨ ヒント', wineBtn: '🎙️ マニのワイン案内', wineStop: '⏹ 案内を止める' },
  { code: 'zh-TW', label: '繁體中文', flag: '🇹🇼', name: '🍇 葡萄精靈 瑪妮', speak: '🎙️ 語音導覽', stop: '⏹ 停止', next: '✨ 小提示', wineBtn: '🎙️ 瑪妮葡萄酒介紹', wineStop: '⏹ 停止導覽' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪', name: '🍇 Weinfee Mani', speak: '🎙️ Anhören', stop: '⏹ Stopp', next: '✨ Tipp', wineBtn: '🎙️ Manis Weinführung', wineStop: '⏹ Stopp' },
  { code: 'fr', label: 'Français', flag: '🇫🇷', name: '🍇 Fée du vin Mani', speak: '🎙️ Écouter', stop: '⏹ Arrêter', next: '✨ Astuce', wineBtn: '🎙️ Guide vin de Mani', wineStop: '⏹ Arrêter' },
  { code: 'it', label: 'Italiano', flag: '🇮🇹', name: '🍇 Fatina del vino Mani', speak: '🎙️ Ascolta', stop: '⏹ Stop', next: '✨ Consiglio', wineBtn: '🎙️ Guida vini di Mani', wineStop: '⏹ Stop' },
];

export const MANI_SCRIPTS = {
  ko: {
    garden: [
      '안녕! 나는 영동 샤토마니의 포도 요정 마니야! 반짝이는 문을 톡 누르면 각 동으로 바로 들어갈 수 있어!',
      '오른쪽 위 [전체 조감도]를 누르면 와이너리 전체를 한눈에 내려다볼 수 있대!'
    ],
    gallery: [
      '여기는 샤토마니 와인 갤러리야! 위에 신년 축배 버튼이나 큰 화면에서 2027년 건배 영상 꼭 봐봐!',
      '진열대의 와인 병을 누르면 샤토마니 와인 8종 설명을 바로 볼 수 있어!'
    ],
    tasting: [
      '여긴 와인 시음 판매장! 영동 캠벨얼리로 만든 샤토마니 레드, 화이트, 로제 와인을 다 만나볼 수 있어!',
      '시음잔 7,000원으로 자유롭게 시음하고 선물세트 샤토 1~4호도 구경해 봐!'
    ],
    cellar: [
      '우와, 200m나 되는 천연 와인 토굴이야! 일 년 내내 13℃로 시원해서 와인이 맛있게 잠자는 비밀 공간이래!',
      '휠이나 슬라이더로 오크통 100여 개 사이를 천천히 걸어봐!'
    ],
    footbath: [
      '따뜻한 와인 족욕장이야! 포도향 솔솔 나는 물에 발을 퐁당 담그면 피로가 사르르 녹아!',
      '1인 7,000원이고 7세 이하 어린이는 무료래!'
    ],
    restaurant: [
      '맛있는 냄새! 와인 레스토랑에서는 샤토마니 와인이랑 딱 어울리는 멋진 요리를 먹을 수 있어!',
      '포도 덩굴 온실 아래에서 삼겹살과 오리구이에 와인 한 잔 어때?'
    ],
    cafe: [
      '여기는 향긋한 해독 미팅 상담카페야! 몸에 좋은 효소랑 미네랄 상담도 받고, 편하게 앉아 쉬어가자!',
      '테이블에 앉아 차 한 잔 하며 여유롭게 이야기를 나눠봐!'
    ],
    workshop: [
      '여기는 와인 비누 공방! 포도 폴리페놀이 듬뿍 들어간 나만의 예쁜 비누를 직접 만들어 볼 수 있대!',
      '따뜻한 뱅쇼 만들기와 향균 패브리즈 체험도 인기 만점이야!'
    ],
    room: [
      '포도밭이 쫙 펼쳐진 아늑한 와인 스테이야! 여기서 하룻밤 푹 쉬면 정말 행복할 거야!',
      '창밖으로 담쟁이 덮인 샤토마니 본관이 한눈에 보인대!'
    ],
    sauna: [
      '따뜻하고 포근한 편백 힐링 사우나야! 와이너리 여행의 피로를 여기서 싹 녹여봐!',
      '은은한 편백나무 향기 속에서 하루를 포근하게 마무리해 봐!'
    ],
    hall: [
      '여긴 와인 아카데미와 강의장이야! 워크숍이랑 재미있는 와인 수업이 열리는 곳이지!',
      '아래에서 인원을 입력하면 좌석 배치가 강의식·극장식·그룹식으로 짠 하고 바뀌어!'
    ],
    vineyard: [
      '햇살 쨍쨍한 영동 포도밭이야! 가을에는 주렁주렁 열린 포도를 직접 따는 체험도 한대!',
      '계절 버튼을 눌러서 봄·여름·수확철·겨울 포도밭 풍경도 바꿔봐!'
    ],
    wedding: [
      '와아, 너무 예쁘다! 포도밭을 배경으로 열리는 로맨틱한 야외 웨딩 가든이야!',
      '야외 예식 대관료는 무료고, 온실 레스토랑에서 멋진 피로연도 열 수 있대!'
    ],
    platform: [
      '칙칙폭폭! 영동 국악와인열차에 탔어! 신나는 국악이랑 와인이 함께하는 특별한 기차 여행 떠나자!',
      '열차 문을 누르면 1호차 개별룸과 4호차 이벤트칸으로 바로 들어갈 수 있어!'
    ],
    car1: [
      '여긴 국악와인열차 1호차, 가족과 연인을 위한 아늑한 개별룸이야! 창밖 풍경 보면서 오붓하게 영동으로 달려가자!',
      '2인·4인·6인실로 나뉘어 있어서 프라이빗하게 와인을 즐길 수 있대!'
    ],
    eventcar: [
      '와아, 신난다! 4호차 이벤트칸 와인바야! 흥겨운 국악 공연 보면서 영동 와인을 즐길 수 있는 최고의 공간이야!',
      '중앙 무대에서 펼쳐지는 국악 선율과 함께 영동 와인 한 잔 즐겨봐!'
    ],
  },
  en: {
    garden: [
      "Hi! I'm Mani, the little grape fairy of Château Mani in Yeongdong! Tap any glowing door to step right into each building!",
      "Click the Aerial View button at the top to see the whole winery from the sky!"
    ],
    gallery: [
      "Welcome to the Château Mani Wine Gallery! Don't miss the 2027 New Year Toast video on the big screen!",
      "Tap any wine bottle on the display to discover our eight signature Yeongdong wines!"
    ],
    tasting: [
      "This is the Wine Tasting & Shop! Sample our red, white, and rosé wines crafted from Yeongdong Campbell Early grapes!",
      "Grab a tasting glass and explore our Château gift sets too!"
    ],
    cellar: [
      "Whoa, it's a 200-meter natural underground wine cellar! It stays a cool 13 degrees all year so the wine sleeps and ages deliciously!",
      "Use the slider or scroll to stroll past a hundred oak barrels!"
    ],
    footbath: [
      "Time for the warm Wine Footbath! Dip your feet in grape-scented wine water and feel all your tiredness melt away!",
      "It's super relaxing, and kids under seven can enjoy it for free!"
    ],
    restaurant: [
      "Mmm, smells yummy! At our Greenhouse Wine Restaurant, you can enjoy delicious dishes paired perfectly with Château Mani wine!",
      "Dine right under the lush grapevine canopy!"
    ],
    cafe: [
      "Welcome to our cozy Detox & Meeting Café! Sip something refreshing, chat about enzymes and minerals, and take a sweet break!",
      "Pull up a chair and enjoy a peaceful moment here!"
    ],
    workshop: [
      "Welcome to the Wine Craft Workshop! Make your very own wine soap packed with grape polyphenols, or try brewing warm vin chaud!",
      "It's a fun hands-on memory you can take right home!"
    ],
    room: [
      "Look at this cozy Wine Stay overlooking the vineyards! Spending a peaceful night here feels like a dream!",
      "You can even spot the ivy-covered main château right out the window!"
    ],
    sauna: [
      "Step into our warm Cypress Healing Sauna! Let the gentle hinoki wood aroma wash away every bit of travel fatigue!",
      "The coziest way to end your winery day!"
    ],
    hall: [
      "This is the Wine Academy & Lecture Hall, where fun wine classes and workshops come alive!",
      "Type in your group size below and watch the seating magically rearrange!"
    ],
    vineyard: [
      "Welcome to our sunny Yeongdong Vineyard! In August, you can even pick plump, sweet grapes right off the vine!",
      "Try tapping the season buttons to see the vineyard transform all year round!"
    ],
    wedding: [
      "Ooh, so dreamy! This is our romantic outdoor Wedding Garden surrounded by lush vineyards!",
      "The garden venue is free to book, with receptions right at our greenhouse restaurant!"
    ],
    platform: [
      "Choo-choo! Welcome to the Gugak Wine Train platform! Get ready for a magical train ride filled with Korean traditional music and wine!",
      "Tap the train door to step inside our cozy compartments!"
    ],
    car1: [
      "Here is Car 1, filled with cozy private rooms for families and couples! Watch the countryside roll by as we head to Yeongdong!",
      "Private two, four, and six-seat cabins make the ride extra special!"
    ],
    eventcar: [
      "Woohoo, party time! Welcome to the Car 4 Event Wine Bar, where live Gugak music meets delicious Yeongdong wine!",
      "Enjoy the stage performance with a chilled glass in hand!"
    ],
  },
  ja: {
    garden: [
      'こんにちは！ヨンドン・シャトーマニのぶどうの妖精マニだよ！光るドアをタップすると、それぞれの館にすぐ入れるよ！',
      '上の全体マップを押すと、ワイナリー全体を上空から見渡せるんだって！'
    ],
    gallery: [
      'ここはシャトーマニのワインギャラリーだよ！大きなスクリーンや新年乾杯ボタンで2027年の乾杯ムービーをぜひ見てね！',
      '並んでいるワインボトルを押すと、8種類のワイン紹介が開くよ！'
    ],
    tasting: [
      'ワイン試飲・ショップだよ！ヨンドン産キャンベル・アーリーで作った赤・白・ロゼワインを全部味わえるんだ！',
      'ステキなギフトセットや個人セラーもゆっくり見ていってね！'
    ],
    cellar: [
      'わあ、200メートルもある天然の地下ワイン洞窟だよ！一年中13度で涼しくて、ワインがおいしく眠る秘密の場所なんだって！',
      'スライダーやスクロールで、100個以上のオーク樽の間を歩いてみてね！'
    ],
    footbath: [
      'ぽかぽかのワイン足湯だよ！ぶどうの香りがふわっと広がるお湯に足をつけると、疲れがすーっと溶けるよ！',
      '7歳以下の子どもは無料で楽しめるんだって！'
    ],
    restaurant: [
      'いい匂い！ぶどう棚の温室レストランでは、シャトーマニのワインにぴったりの美味しい料理が味わえるよ！',
      'サムギョプサルや鴨焼きと一緒にワインを一杯いかが？'
    ],
    cafe: [
      'ここは香り豊かなデトックス・相談カフェだよ！体にやさしい酵素やミネラルのお話も聞けて、ほっとひと息つける空間なんだ！',
      'テーブルでゆったりおしゃべりを楽しんでね！'
    ],
    workshop: [
      'ワイン体験工房だよ！ぶどうのポリフェノールたっぷりの手作りワイン石けんや、温かいヴァンショー作りが体験できるんだって！',
      '旅の思い出にぴったりの可愛いお土産が作れるよ！'
    ],
    room: [
      'ぶどう畑が広がる、あたたかいワインステイの客室だよ！ここで一泊ゆっくり過ごしたら最高に幸せだね！',
      '窓からはツタに包まれた本館も見えるんだよ！'
    ],
    sauna: [
      'ぽかぽか気持ちいいヒノキのヒーリングサウナだよ！ワイナリー旅の疲れをここでじんわり癒やしてね！',
      'やさしい木の香りに包まれて、一日を心地よく締めくくろう！'
    ],
    hall: [
      'ここはワインアカデミーと講義ホールだよ！楽しいワイン講座やワークショップが開かれる場所なんだ！',
      '下で人数を入れると、座席レイアウトがぱっと変わるよ！'
    ],
    vineyard: [
      '太陽いっぱいのヨンドンぶどう畑だよ！8月にはたわわに実ったぶどう狩り体験もできるんだって！',
      '季節ボタンを押して、春夏秋冬のぶどう畑も見てみてね！'
    ],
    wedding: [
      'わあ、とってもきれい！ぶどう畑に囲まれたロマンチックなガーデンウェディング会場だよ！',
      '会場レンタルは無料で、温室レストランでパーティーもできるんだって！'
    ],
    platform: [
      'しゅっぽっぽ！ヨンドン国楽ワイン列車のホームだよ！楽しい国楽の音色とワインが一緒に楽しめる特別な列車旅へ出発しよう！',
      '列車のドアを押すと、客車の中に入れるよ！'
    ],
    car1: [
      'ここは国楽ワイン列車の1号車、家族やカップル向けの個室だよ！車窓の景色を眺めながらヨンドンへ走ろう！',
      'プライベートな空間でゆったりワインを楽しめるんだって！'
    ],
    eventcar: [
      'わーい、楽しい！4号車のイベント車両ワインバーだよ！迫力の国楽ライブを見ながらヨンドンワインを楽しめる最高の空間だよ！',
      '中央ステージの演奏と一緒に乾杯しよう！'
    ],
  },
  'zh-TW': {
    garden: [
      '哈囉！我是永同夏多瑪妮的葡萄精靈瑪妮！輕點發光的門，就能馬上走進各個主題館喔！',
      '點右上角的全區俯瞰圖，就能從空中欣賞整座酒莊喔！'
    ],
    gallery: [
      '這裡是夏多瑪妮葡萄酒藝廊！別忘了點上方的新年乾杯按鈕或大螢幕，欣賞2027年乾杯影片喔！',
      '點選架上的酒瓶，就能認識我們八款人氣葡萄酒！'
    ],
    tasting: [
      '這裡是品酒與選購館！用永同坎貝爾葡萄釀造的紅酒、白酒、粉紅酒，通通都能在這裡品嚐到喔！',
      '還可以順便看看超受歡迎的禮盒組和私人酒窖！'
    ],
    cellar: [
      '哇，這是有兩百公尺長的天然地下酒窖喔！一年四季保持十三度微涼，是葡萄酒香甜熟睡的秘密基地呢！',
      '滑動滾輪或拉桿，就能漫步在一百多個橡木桶之間喔！'
    ],
    footbath: [
      '暖呼呼的葡萄酒足浴池來囉！把腳泡進散發葡萄香氣的溫水裡，旅途的疲勞瞬間融化喔！',
      '七歲以下的小朋友還能免費體驗呢！'
    ],
    restaurant: [
      '好香喔！在葡萄藤溫室餐廳裡，可以品嚐跟夏多瑪妮葡萄酒絕配的美味料理喔！',
      '在綠意盎然的葡萄藤下邊吃烤肉邊小酌，超幸福的！'
    ],
    cafe: [
      '這裡是溫馨的排毒諮詢咖啡廳！可以聊聊健康的酵素與礦物質，也能坐下來悠閒休息喔！',
      '找個舒服的座位，享受一段放鬆的午後時光吧！'
    ],
    workshop: [
      '歡迎來到手作工坊！你可以親手做出滿滿葡萄多酚的葡萄酒香皂，還能體驗熱紅酒DIY喔！',
      '把親手做的小禮物帶回家，超有紀念價值的！'
    ],
    room: [
      '這裡是面向整片葡萄園的溫馨酒莊民宿！在這裡住上一晚，一定會超級幸福的！',
      '從窗外還能看見爬滿常春藤的酒莊本館喔！'
    ],
    sauna: [
      '暖洋洋的扁柏療癒桑拿來囉！讓淡雅的木頭香氣幫你把一整天的疲憊通通趕跑吧！',
      '這是結束酒莊小旅行最舒服的方式喔！'
    ],
    hall: [
      '這裡是葡萄酒學院與講堂！企業研習和有趣的品酒課程都在這裡舉辦喔！',
      '在下面輸入人數，座位排列就會像變魔術一樣自動切換喔！'
    ],
    vineyard: [
      '陽光燦爛的永同葡萄園到囉！每年八月還能親手採摘飽滿香甜的葡萄喔！',
      '點點看季節按鈕，欣賞葡萄園春夏秋冬的迷人風景吧！'
    ],
    wedding: [
      '哇，好夢幻喔！這是以葡萄園為背景的浪漫戶外婚禮花園！',
      '戶外場地免費租借，還能在溫室餐廳舉辦溫馨婚宴呢！'
    ],
    platform: [
      '嗚嗚七洽！歡迎來到永同國樂葡萄酒列車月台！準備好搭上結合傳統國樂與美酒的夢幻火車了嗎？',
      '點一下車門，就能走進車廂裡面探險喔！'
    ],
    car1: [
      '這裡是一號車廂，專為家人和情侶打造的溫馨包廂！看著窗外風景，一起開開心心前往永同吧！',
      '有兩人、四人和六人包廂，既私密又自在喔！'
    ],
    eventcar: [
      '哇，好熱鬧呀！這裡是四號活動車廂葡萄酒吧！邊聽現場國樂演奏邊品嚐永同葡萄酒，太棒了！',
      '快和大家一起舉杯，享受最歡樂的列車派對吧！'
    ],
  },
  de: {
    garden: [
      'Hallo! Ich bin Mani, die kleine Traubenfee von Château Mani in Yeongdong! Tipp auf eine leuchtende Tür, um direkt einzutreten!',
      'Klick oben auf die Luftansicht, um das ganze Weingut von oben zu entdecken!'
    ],
    gallery: [
      'Willkommen in der Château Mani Weingalerie! Schau dir unbedingt das Neujahrs-Toast-Video 2027 auf der großen Leinwand an!',
      'Tipp auf eine Weinflasche im Regal, um unsere acht besonderen Weine kennenzulernen!'
    ],
    tasting: [
      'Hier ist die Weinprobe und der Shop! Probiere unsere Rot-, Weiß- und Roséweine aus echten Yeongdong-Trauben!',
      'Entdecke auch unsere beliebten Geschenksets und privaten Weinkeller!'
    ],
    cellar: [
      'Wow, ein zweihundert Meter langer Natur-Weintunnel! Bei kühlen dreizehn Grad das ganze Jahr über schlummert und reift der Wein hier perfekt!',
      'Spaziere mit dem Schieberegler ganz entspannt an über hundert Eichenfässern vorbei!'
    ],
    footbath: [
      'Zeit für das warme Weinfußbad! Tauche deine Füße in duftendes Traubenwasser und spüre, wie alle Müdigkeit verfliegt!',
      'Super entspannend – und Kinder unter sieben Jahren sind kostenlos dabei!'
    ],
    restaurant: [
      'Mmmh, das riecht köstlich! Im Gewächshaus-Weinrestaurant warten leckere Gerichte, perfekt abgestimmt auf Château Mani Wein!',
      'Genieße ein Glas Wein direkt unter dem grünen Weinrebendach!'
    ],
    cafe: [
      'Willkommen im gemütlichen Detox- und Meeting-Café! Hier kannst du dich über Enzyme und Mineralien informieren und entspannt plaudern!',
      'Nimm Platz und gönn dir eine wohltuende Pause!'
    ],
    workshop: [
      'Willkommen in der Kreativ-Werkstatt! Stelle deine eigene Weinseife mit Trauben-Polyphenolen her oder mixe würzigen Glühwein!',
      'Ein tolles Andenken zum Selbstmachen und Mitnehmen!'
    ],
    room: [
      'Schau mal, wie gemütlich unser Wine Stay mit Blick auf die Weinberge ist! Eine Nacht hier ist einfach traumhaft!',
      'Durch das Fenster siehst du sogar das efeubewachsene Hauptgebäude!'
    ],
    sauna: [
      'Tritt ein in unsere warme Zypressen-Heilsauna! Der sanfte Holzduft lässt jede Reisemüdigkeit im Nu verschwinden!',
      'Der gemütlichste Abschluss für deinen Tag auf dem Weingut!'
    ],
    hall: [
      'Hier sind die Weinakademie und die Vortragssäle für Workshops und spannende Weinkurse!',
      'Gib unten deine Gruppengröße ein und sieh zu, wie sich die Bestuhlung magisch anpasst!'
    ],
    vineyard: [
      'Willkommen in unserem sonnigen Weinberg in Yeongdong! Im August kannst du hier sogar süße Trauben direkt von der Rebe pflücken!',
      'Probiere die Jahreszeiten-Buttons aus und erlebe den Weinberg das ganze Jahr über!'
    ],
    wedding: [
      'Oh, wie romantisch! Unser traumhafter Hochzeitsgarten mitten zwischen den grünen Weinbergen!',
      'Die Gartenmiete ist kostenlos, und die Feier findet direkt im Gewächshaus-Restaurant statt!'
    ],
    platform: [
      'Tschu-tschu! Willkommen am Bahnsteig des Gugak-Weinzugs! Mach dich bereit für eine zauberhafte Zugfahrt mit koreanischer Musik und Wein!',
      'Tipp auf die Zugtür, um in die gemütlichen Abteile einzusteigen!'
    ],
    car1: [
      'Hier ist Wagen eins mit gemütlichen Privatabteilen für Familien und Paare! Genieß die Landschaft auf dem Weg nach Yeongdong!',
      'Zwei-, Vier- und Sechs-Personen-Abteile machen die Fahrt besonders privat!'
    ],
    eventcar: [
      'Juhu, Partyzeit! Willkommen in der Event-Weinbar in Wagen vier, wo Live-Gugak-Musik auf feinen Yeongdong-Wein trifft!',
      'Erlebe die Bühnenshow mit einem kühlen Glas Wein in der Hand!'
    ],
  },
  fr: {
    garden: [
      'Coucou ! Je suis Mani, la petite fée du raisin de Château Mani à Yeongdong ! Touche une porte lumineuse pour entrer dans chaque pavillon !',
      'Clique en haut sur la vue aérienne pour admirer tout le domaine vu du ciel !'
    ],
    gallery: [
      'Bienvenue dans la Galerie du Vin Château Mani ! Ne manque pas la vidéo des vœux 2027 sur le grand écran !',
      'Touche les bouteilles exposées pour découvrir nos huit vins emblématiques !'
    ],
    tasting: [
      'Voici l’espace dégustation et la boutique ! Goûte nos vins rouges, blancs et rosés élaborés avec les raisins de Yeongdong !',
      'Découvre aussi nos jolis coffrets cadeaux et nos caves privées !'
    ],
    cellar: [
      'Ouah, un tunnel à vin naturel de deux cents mètres ! À treize degrés toute l’année, le vin y dort paisiblement pour devenir délicieux !',
      'Avance doucement entre plus de cent fûts de chêne avec le curseur !'
    ],
    footbath: [
      'C’est l’heure du bain de pieds au vin bien chaud ! Plonge tes pieds dans l’eau parfumée au raisin et oublie toute fatigue !',
      'Un pur bonheur, et c’est gratuit pour les enfants de moins de sept ans !'
    ],
    restaurant: [
      'Mmm, ça sent trop bon ! Au restaurant sous la serre de vignes, savoure des plats délicieux accordés aux vins Château Mani !',
      'Un verre de vin sous les vignes grimpantes, quel délice !'
    ],
    cafe: [
      'Bienvenue dans notre doux café détox et rencontres ! Viens découvrir les enzymes et minéraux tout en faisant une pause agréable !',
      'Installe-toi confortablement pour un moment tout en douceur !'
    ],
    workshop: [
      'Bienvenue à l’atelier créatif ! Fabrique ton propre savon au vin riche en polyphénols de raisin ou prépare un bon vin chaud !',
      'Un super souvenir fait main à emporter chez soi !'
    ],
    room: [
      'Regarde ce charmant séjour Wine Stay face aux vignobles ! Passer une nuit ici, c’est un vrai rêve !',
      'Par la fenêtre, on aperçoit même le château couvert de lierre !'
    ],
    sauna: [
      'Entre dans notre doux sauna bien-être en cyprès ! Son parfum boisé apaise toute la fatigue du voyage !',
      'La façon la plus cocooning de finir ta journée au domaine !'
    ],
    hall: [
      'Voici l’Académie du Vin et ses salles de conférence pour les ateliers et cours d’œnologie !',
      'Entre le nombre d’invités ci-dessous pour voir les sièges se réorganiser comme par magie !'
    ],
    vineyard: [
      'Bienvenue dans notre vignoble ensoleillé de Yeongdong ! En août, tu peux même cueillir de délicieux raisins frais !',
      'Clique sur les saisons pour voir le vignoble changer au fil de l’année !'
    ],
    wedding: [
      'Oh, c’est féerique ! Voici notre jardin de mariage en plein air entouré de vignes !',
      'La location du jardin est gratuite, avec réception possible au restaurant sous la serre !'
    ],
    platform: [
      'Tchou-tchou ! Bienvenue sur le quai du Train du Vin Gugak ! En route pour un voyage magique mêlant musique traditionnelle coréenne et vin !',
      'Touche la porte du train pour découvrir les wagons !'
    ],
    car1: [
      'Voici la voiture une avec ses salons privés pour familles et couples ! Admire le paysage en route vers Yeongdong !',
      'Des cabines privées de deux, quatre ou six places pour un voyage tout confort !'
    ],
    eventcar: [
      'Youpi, c’est la fête ! Bienvenue au bar à vin de la voiture quatre, où la musique Gugak en direct rencontre les vins de Yeongdong !',
      'Profite du spectacle avec un bon verre à la main !'
    ],
  },
  it: {
    garden: [
      'Ciao! Sono Mani, la piccola fatina dell’uva di Château Mani a Yeongdong! Tocca una porta luminosa per entrare subito in ogni padiglione!',
      'Clicca in alto sulla vista aerea per ammirare tutta la tenuta dall’alto!'
    ],
    gallery: [
      'Benvenuti nella Galleria del Vino Château Mani! Non perderti il video del brindisi 2027 sul grande schermo!',
      'Tocca le bottiglie in mostra per scoprire i nostri otto vini più amati!'
    ],
    tasting: [
      'Ecco la sala degustazione e lo shop! Assaggia i nostri vini rossi, bianchi e rosati nati dall’uva di Yeongdong!',
      'Dai un’occhiata anche ai cofanetti regalo e alle cantine private!'
    ],
    cellar: [
      'Wow, una galleria naturale del vino lunga duecento metri! A tredici gradi tutto l’anno, il vino riposa e matura alla perfezione!',
      'Passeggia lentamente tra oltre cento botti di rovere con il cursore!'
    ],
    footbath: [
      'È il momento del caldo pediluvio al vino! Immergi i piedi nell’acqua profumata d’uva e senti sparire ogni stanchezza!',
      'Super rilassante, e i bimbi sotto i sette anni entrano gratis!'
    ],
    restaurant: [
      'Mmm, che profumino! Nel ristorante in serra sotto le viti puoi gustare piatti deliziosi abbinati ai vini Château Mani!',
      'Un calice di vino sotto il pergolato d’uva è pura magia!'
    ],
    cafe: [
      'Benvenuti nel nostro accogliente caffè detox e incontri! Scopri enzimi e minerali mentre ti godi una pausa rilassante!',
      'Accomodati al tavolo per un momento di puro benessere!'
    ],
    workshop: [
      'Benvenuti nel laboratorio creativo! Crea il tuo sapone al vino ricco di polifenoli dell’uva oppure prepara un caldo vin brulé!',
      'Un ricordo fatto a mano tutto da portare a casa!'
    ],
    room: [
      'Guarda che accogliente Wine Stay affacciato sui vigneti! Dormire qui una notte è davvero un sogno!',
      'Dalla finestra si vede persino il castello avvolto dall’edera!'
    ],
    sauna: [
      'Entra nella nostra calda sauna benessere al cipresso! Il profumo del legno scioglie in un attimo la fatica del viaggio!',
      'Il modo più dolce per concludere la giornata in cantina!'
    ],
    hall: [
      'Questa è l’Accademia del Vino con le sale per workshop e corsi divertenti sul vino!',
      'Inserisci qui sotto il numero di ospiti e guarda i posti cambiare come per magia!'
    ],
    vineyard: [
      'Benvenuti nel nostro vigneto soleggiato di Yeongdong! Ad agosto puoi persino raccogliere dolci grappoli d’uva fresca!',
      'Prova i pulsanti delle stagioni per vedere il vigneto trasformarsi tutto l’anno!'
    ],
    wedding: [
      'Oh, che meraviglia! Ecco il nostro romantico giardino per matrimoni immerso tra i vigneti!',
      'Il giardino è gratuito e il ricevimento si può fare nel ristorante in serra!'
    ],
    platform: [
      'Ciuf-ciuf! Benvenuti al binario del Treno del Vino Gugak! Preparati a un viaggio magico tra musica tradizionale coreana e buon vino!',
      'Tocca la porta del treno per salire a bordo!'
    ],
    car1: [
      'Ecco la carrozza uno con accoglienti salottini privati per famiglie e coppie! Goditi il panorama verso Yeongdong!',
      'Cabine private da due, quattro e sei posti per un viaggio speciale!'
    ],
    eventcar: [
      'Evviva, si festeggia! Benvenuti al wine bar eventi della carrozza quattro, dove la musica Gugak dal vivo incontra i vini di Yeongdong!',
      'Brinda con noi mentre ti godi lo spettacolo dal vivo!'
    ],
  },
};

