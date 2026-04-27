# AI와 함께 쓰는 글쓰기

초등학생이 AI와 대화하며 글쓰기를 배우는 Next.js 웹사이트입니다.  
핵심 원칙은 단순합니다.

- AI는 글을 대신 써주지 않습니다.
- AI는 질문하거나, 다른 시각을 보여줍니다.
- 실제 글은 아이가 직접 씁니다.

## 기술 스택

- Next.js 16 App Router
- TypeScript
- Tailwind CSS 4
- Anthropic Messages API
- 클라이언트 상태 관리: `useState`

## 주요 기능

- 메인 페이지
  - 학년 선택
  - `글쓰기 친구`, `반박 도우미` 진입
  - 선생님(부모님)을 위한 안내 팝업
- 글쓰기 친구
  - 주제 입력 후 AI가 5~7개의 질문을 순차적으로 제시
  - 질문 종료 후 `글쓰기 재료 모음` 자동 정리
  - 아이가 직접 쓰는 작성창 제공
- 반박 도우미
  - 주장 입력
  - AI가 친절한 반박 포인트 1~3개 제시
  - 반박별 재반박 작성
  - 최종본 다시 쓰기
- PDF 저장
  - 각 페이지 하단 버튼으로 브라우저 인쇄 창을 열고 PDF로 저장 가능

## 시작 방법

### 1. 의존성 설치

```bash
npm install
```

PowerShell 실행 정책 때문에 문제가 있으면 아래처럼 실행할 수 있습니다.

```bash
npm.cmd install
```

### 2. 환경변수 설정

프로젝트 루트에 `.env.local` 파일을 만들고 아래처럼 입력합니다.

```bash
ANTHROPIC_API_KEY=your_anthropic_api_key
```

선택적으로 모델명을 바꾸고 싶다면 아래도 추가할 수 있습니다.

```bash
ANTHROPIC_MODEL=claude-sonnet-4-20250514
```

기본값은 `claude-sonnet-4-20250514`입니다.  
Anthropic API에서 현재 Claude Sonnet 4 계열의 공식 모델 ID로 사용되도록 코드에 설정해 두었습니다.

### 3. 개발 서버 실행

```bash
npm run dev
```

PowerShell 환경에서는 아래도 가능합니다.

```bash
npm.cmd run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 열면 됩니다.

### 4. 프로덕션 빌드

```bash
npm run build
npm run start
```

## 배포 메모

- Vercel 같은 Next.js 호스팅 환경에 바로 배포할 수 있습니다.
- 배포 환경 변수에 `ANTHROPIC_API_KEY`를 꼭 추가해 주세요.
- 데이터베이스를 사용하지 않기 때문에 별도 저장소 설정이 필요 없습니다.

## 폴더 구조

```text
src/
  app/
    api/
      debate-helper/
      writing-buddy/
    debate-helper/
    writing-buddy/
    globals.css
    layout.tsx
    page.tsx
  lib/
    anthropic.ts
    guards.ts
    pdf.ts
    prompts.ts
```

## 가드레일 메모

- 요청하신 시스템 프롬프트는 코드에 그대로 보존했습니다.
- 아이가 "그냥 글 써줘"라고 요청하면 고정 응답으로 막습니다.
- 금지된 표현인 `예시 문장:`, `이렇게 써봐:`, `다음과 같이 쓸 수 있어:`가 응답에 들어오면 안전 응답으로 대체합니다.
