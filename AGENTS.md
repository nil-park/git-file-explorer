# AGENTS.md

## 리포지토리

- 원격 저장소: https://github.com/nil-park/git-file-explorer

## 필독 문서

- [README.md](README.md): 프로젝트 개요
- [docs/setup/vscode-docs.md](docs/setup/vscode-docs.md): VS Code 확장 공식 문서와 원문 조회 방법
  - 매니페스트나 VS Code 확장 API를 사용하는 코드를 수정하기 전에 해당 공식 문서 원문을 읽는다.

## 언어

- `AGENTS.md`, `README.md`, 이슈와 `docs/` 아래의 문서는 한국어로 쓴다.
- 커밋 메시지와 PR 제목 및 본문은 영어로 쓴다.

## 포매팅

- Markdown, JSON, YAML, TypeScript, JavaScript 파일은 Prettier로 포매팅한다.
- 파일을 고친 뒤와 커밋하기 전에 `make format`을 실행하고 `make test`로 확인한다.
- `make format`은 한국어 문체와 사용하지 않는 `quote` 예외도 검사한다.
  - 검사기와 사전을 갱신할 때는 claude-workflow-kit의 부트스트랩 템플릿과 대조한다.
  - 검사 안내 문구는 mem4j의 `한국어 문체 교정` 스코프를 가리키게 유지한다.
  - 에이전트가 추가한 예외에는 `"confirmed": false`를 기록하고, 사용자가 확인한 뒤에만 `true`로 바꾼다.
- Prettier는 줄바꿈한 산문 줄이 `+`, `-`, `*`로 시작하면 해당 기호를 목록 기호로 읽으므로 주의한다.
