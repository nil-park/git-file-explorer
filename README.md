# Git File Explorer

Git이 추적하는 파일만 VS Code Explorer의 별도 파일 트리에 표시하기 위한 확장 프로그램이다.
현재 개발 중이다.

VS Code 1.107.0 이상과 이를 기반으로 하는 Antigravity IDE를 지원한다.

## 사용 방법

- 폴더를 열면 Explorer의 Git File Explorer 뷰에 첫 번째 워크스페이스 폴더 아래에서 Git이 추적하는 파일이 트리로 표시된다.
- 파일을 클릭하면 편집기에서 열린다.
- Git 인덱스가 변경되거나 편집기 창이 다시 포커스를 얻으면 추적 파일 목록을 자동으로 조회한다.
- 뷰 제목 옆의 새로고침 버튼을 눌러 직접 조회할 수도 있다.
- 작업 트리에서만 삭제한 파일은 `git rm`이나 `git add`로 삭제 상태를 인덱스에 반영하기 전까지 트리에 남는다.
- Git은 `PATH`에서 실행할 수 있어야 한다.

## 개발 방법

- `npm ci`로 개발 의존성을 설치한다.
- 지원하는 편집기에서 저장소를 열고 `F5`를 누르면 빌드한 뒤 Extension Development Host가 실행된다.
- `make format`으로 포매팅, 자동 린트 수정 및 한국어 문체 검사를 실행한다(Python 3 필요).
- `make test`로 포맷, 린트, 빌드 및 단위 테스트를 확인한다.
- `make package`로 `dist/`에 설치 가능한 VSIX 파일을 생성한다.

생성한 VSIX 파일을 설치하려면 다음 명령을 실행한다.

```sh
code --install-extension dist/git-file-explorer-0.0.1.vsix
```
