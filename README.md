# 와인코리아 3D MR 가상체험관 · 샤토마니 (Château Mani)

충북 영동 **와인코리아(주) · 샤토마니 와이너리**의 주요 공간과 프로그램을 온라인 3D 가상환경에서 직접 걸어 다니며 체험하고 예약할 수 있는 인터랙티브 Web3D 앱입니다.

## 주요 기능
- **실사 기반 3D MR 가상체험 (`web3d/`)**: 본관 정원에서 각 카테고리 동(와인동·체험/식음동·스테이동·아카데미동·포도밭/웨딩·국악와인열차)으로 실제 문을 통해 입장하고, **[전체 조감도]**로 전체 부지를 조망할 수 있습니다.
- **포도 요정 캐릭터 도슨트 "마니"**: 4가지 포즈 애니메이션과 12개 공간별 한국어 신경망 음성 가이드(Gemini 2.5 Flash TTS)를 제공합니다.
- **와인 갤러리 2027 신년 축배 영상**: 실사 인물 5인 건배 영상(`gallery-toast.mp4`)과 실제 녹음 와인 스토리 음성(`wine-story.mp3`) + 동기화 자막을 지원합니다.
- **투어·대관·숙박 예약 드로어**: 상품·날짜·인원·강의장 배치·숙박 패키지를 선택해 예약 문의를 구성할 수 있습니다.

## 로컬 실행
```bash
npm run dev
# 또는
python -m http.server 5173 --directory web3d
```
브라우저에서 `http://localhost:5173/` 접속

## GitHub 업로드 및 자동 배포 (GitHub Pages)
이 저장소에는 GitHub Pages 자동 배포 워크플로우(`.github/workflows/deploy-pages.yml`)가 포함되어 있습니다.

1. GitHub에서 새 저장소(예: `winekorea-web3d`)를 생성합니다.
2. 아래 명령어로 업로드합니다.
```bash
git branch -M main
git remote add origin https://github.com/<본인아이디>/<저장소이름>.git
git push -u origin main
```
3. GitHub 저장소의 **Settings → Pages → Build and deployment → Source**를 **`GitHub Actions`**로 선택합니다.
4. `main` 브랜치에 푸시할 때마다 `web3d/` 폴더가 자동으로 배포됩니다.

## Vercel / Netlify 1클릭 배포
- **Vercel**: GitHub 저장소 연결 시 `vercel.json`이 `web3d`를 자동 인식해 즉시 배포됩니다.
- **Netlify**: GitHub 저장소 연결 시 `netlify.toml`이 `web3d`를 자동 인식해 즉시 배포됩니다.

