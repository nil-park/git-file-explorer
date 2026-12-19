# Git File Explorer

Git이 추적하는 파일과 설정에서 지정한 예외 파일을 VS Code Explorer의 별도 파일 트리에 표시하기 위한 확장 프로그램이다.
현재 개발 중이다.

VS Code 1.107.0 이상과 이를 기반으로 하는 Antigravity IDE를 지원한다.

## 해결하는 문제

홈 디렉터리에 있는 `.bashrc` 같은 설정 파일을 Git으로 관리할 때처럼, 추적하지 않는 파일이 훨씬 많은 저장소가 있다. 이런 저장소는 `.gitignore`에서 모든 파일을 무시한 뒤 필요한 파일만 추적하도록 허용하기도 한다.

```gitignore
/*
!/.bashrc
!/.gitconfig
```

기본 Explorer에는 추적하지 않는 파일까지 모두 표시되어 관리하는 파일을 찾기 어렵다. 이 확장의 트리를 쓰면 관리하는 파일만 모아 볼 수 있다.

## 사용 방법

- 확장을 활성화하면 Explorer의 Git File Explorer 뷰에 첫 번째 워크스페이스 폴더 아래에서 Git이 추적하는 파일과 설정으로 지정한 예외 파일이 트리로 표시된다.
- 파일을 클릭하면 편집기에서 열린다.
- 파일이나 폴더를 우클릭해 절대 경로(`Copy Path`)나 상대 경로(`Copy Relative Path`)를 복사할 수 있다.
  - 상대 경로는 첫 번째 워크스페이스 폴더를 기준으로 한다.
  - Windows 로컬 창에서는 Git Bash용 명령 두 개를 추가로 제공한다.
    - `Copy Path (Bash)`는 `/c/Git/app/src/main.ts` 형식으로 복사한다.
    - `Copy Relative Path (Bash)`는 `src/main.ts` 형식으로 복사한다.
- Windows 로컬 창에서는 파일이나 폴더를 우클릭해 복사(`Copy`)하고 붙여넣을(`Paste`) 수 있다.
  - Windows 탐색기나 다른 VS Code 창의 기본 Explorer와도 파일을 주고받을 수 있다.
  - 이름이 겹치면 덮어쓰지 않고 `a copy.txt`처럼 새 이름으로 저장한다.
  - 붙여넣은 파일은 `git add`를 하거나 예외 파일로 지정하기 전까지 트리에 보이지 않는다.
- Git 인덱스가 변경되거나 편집기 창이 다시 포커스를 얻으면 파일 목록을 자동으로 조회한다.
- 뷰 제목 옆의 새로고침 버튼을 눌러 직접 조회할 수도 있다.
- Git이 추적하는 파일을 작업 트리에서만 삭제하면 `git rm`이나 `git add`로 삭제 상태를 인덱스에 반영하기 전까지 트리에 남는다.
- Git은 `PATH`에서 실행할 수 있어야 한다.

## 설정

기본적으로 확장은 비활성화되어 있다. 워크스페이스 설정인 `.vscode/settings.json`에 다음과 같이 설정을 추가하는 것을 권장한다.

```json
{
  "gitFileExplorer.enabled": true,
  "gitFileExplorer.include": [".config/app/**", "local-notes.md"]
}
```

- `gitFileExplorer.enabled`는 확장 기능의 활성화 여부를 정하며 기본값은 `false`이다.
- `gitFileExplorer.include`는 첫 번째 워크스페이스 폴더를 기준으로 사용할 VS Code glob의 배열이다. 기본값은 `[]`이다.
  - Git으로 추적하지 않거나 무시하는 파일도 glob에 맞으면 표시한다. `files.exclude`와 `search.exclude` 설정은 적용하지 않는다.
  - `.vscode` 아래의 파일은 이 설정에 적지 않아도 항상 표시한다.
  - 예외 파일의 생성 및 삭제는 다음 조회에서 반영된다.
- 설정 변경은 창을 새로고침하지 않아도 반영된다.
- `**/settings.json`이나 `*.md`처럼 폴더 이름으로 시작하지 않는 glob은 첫 번째 워크스페이스 폴더 전체를 검색한다. 홈 디렉터리처럼 큰 폴더에서는 느리므로 `.config/app/**`나 `local-notes.md`처럼 폴더나 파일을 지정하는 것을 권장한다.

## 개발 방법

- `npm ci`로 개발 의존성을 설치한다.
- 지원하는 편집기에서 저장소를 열고 `F5`를 누르면 빌드한 뒤 Extension Development Host가 실행된다.
- `make format`으로 포매팅, 자동 린트 수정 및 한국어 문체 검사를 실행한다(Python 3 필요).
- `make test`로 포맷, 린트, 빌드 및 단위 테스트를 확인한다.
- `make package`로 `dist/`에 설치 가능한 VSIX 파일을 생성한다.
