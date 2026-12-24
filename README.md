# my-auto-deploy-site

투자 도우미 웹앱입니다. (임시 이름: 투자노트)

## 개발

```
npm install
npm run dev     # 개발 서버
npm test        # 계산 로직 테스트
npm run build   # dist/ 생성
```

- `site/src/lib/` 계산, 저장, 예시 데이터
- `site/src/pages/` 화면
- 사이트 이름은 `site/src/brand.ts`와 `site/index.html`에서 바꿉니다.
- RS와 계절성 화면의 숫자는 화면 확인용 예시이며 실제 시세가 아닙니다.

## 자동배포

`main` 브랜치에 push하면 Netlify가 `npm run build`를 실행하고 `dist/`를 게시합니다 (`netlify.toml` 참고).
