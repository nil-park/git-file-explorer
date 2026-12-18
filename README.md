# Git File Explorer

Git이 추적하는 파일만 VS Code Explorer의 별도 파일 트리에 표시하기 위한 확장 프로그램이다.
현재 개발 중이다.

VS Code 1.107.0 이상과 이를 기반으로 하는 Antigravity IDE를 지원한다.

## 개발 방법

- `npm ci`로 개발 의존성을 설치한다.
- 지원하는 편집기에서 저장소를 열고 `F5`를 누르면 빌드한 뒤 Extension Development Host가 실행된다.
- `make format`으로 포매팅, 자동 린트 수정 및 한국어 문체 검사를 실행한다(Python 3 필요).
- `make test`로 포맷, 린트 및 빌드를 확인한다.
- `make package`로 `dist/`에 설치 가능한 VSIX 파일을 생성한다.

생성한 VSIX 파일을 설치하려면 다음 명령을 실행한다.

```sh
code --install-extension dist/git-file-explorer-0.0.1.vsix
```
