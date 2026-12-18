# Git File Explorer

Git이 추적하는 파일만 VS Code Explorer의 별도 파일 트리에 표시하기 위한 확장 프로그램이다.
현재 개발 중이다.

## 개발 방법

- `npm ci`로 개발 의존성을 설치한다.
- VS Code에서 저장소를 열고 `F5`를 누르면 빌드한 뒤 Extension Development Host가 실행된다.
- `make format`으로 포매팅과 자동 린트 수정을 실행한다.
- `make test`로 포맷, 린트 및 빌드를 확인한다.
- `make package`로 설치 가능한 VSIX 파일을 생성한다.

생성한 VSIX 파일을 설치하려면 다음 명령을 실행한다.

```sh
code --install-extension git-file-explorer-0.0.1.vsix
```
