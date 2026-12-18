# VS Code 확장 공식 문서

VS Code 확장 매니페스트 및 API를 사용하기 전에 관련 공식 문서의 원문을 읽는다.

## 원문 조회

공식 문서 URL 끝에 `.md`를 붙여 `curl`로 Markdown 원문을 받는다.
원문은 `.spec-docs/`에 저장하고 파일명 끝에 받은 날짜를 `YYMMDD`로 붙인다.
받은 지 15일이 지나지 않은 원문이 있으면 그 파일을 읽는다.

저장소 루트에서 Git Bash로 실행한다.

```bash
curl -fsSL --create-dirs https://code.visualstudio.com/api/extension-guides/tree-view.md \
  -o .spec-docs/tree-view-$(date +%y%m%d).md
```

`.spec-docs/`의 원문은 커밋하지 않는다.

## 문서 목록

| 문서                 | 원문 URL                                                                            | 읽을 시점                               |
| -------------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| Tree View 가이드     | <https://code.visualstudio.com/api/extension-guides/tree-view.md>                   | 트리 뷰 구현 및 수정                    |
| Views UX 지침        | <https://code.visualstudio.com/api/ux-guidelines/views.md>                          | 뷰 구성 및 UI 수정                      |
| Contribution Points  | <https://code.visualstudio.com/api/references/contribution-points.md>               | `contributes` 설정 수정                 |
| Activation Events    | <https://code.visualstudio.com/api/references/activation-events.md>                 | 확장 활성화 조건 수정                   |
| 확장 매니페스트      | <https://code.visualstudio.com/api/references/extension-manifest.md>                | 확장 매니페스트 수정                    |
| Extension Host       | <https://code.visualstudio.com/api/advanced-topics/extension-host.md>               | 확장 호스트, 진입점 및 런타임 설정 수정 |
| 패키징과 배포        | <https://code.visualstudio.com/api/working-with-extensions/publishing-extension.md> | VSIX 패키징 및 배포 설정 수정           |
| VS Code API 레퍼런스 | <https://code.visualstudio.com/api/references/vscode-api.md>                        | 개별 확장 API 사용법 확인               |

VS Code API 레퍼런스는 약 2.4MB이므로 필요할 때 내려받고 필요한 API를 검색해 읽는다.
