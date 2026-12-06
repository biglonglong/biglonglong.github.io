---
draft: false

title: "Work Specification"
description: "开发配置及其规范"
date: 2025-04-13
author: ["biglonglong"]

tags: ["skills", "summary"]
summary: ""

math: false
weight:
cover:
    image: ""
    caption: ""
    alt: ""
    relative: false
    hidden: true

showToc: true
TocOpen: true
comments: true
---



## System Init

| 软件                                                         | 配置要点                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| 磁盘规划                                                     | Win -> `D:\`用于安装应用程序，`E:\`用于数据缓存、临时文件，``USB flash drive`存放便携资料；<br>Linux -> `SSD`装系统和日常数据：`/boot/efi`（UEFI 启动）、`/`（系统根目录）、`/home`（用户文件），`HDD`放大文件和交换：`/mnt/data`（大文件）、可选的 swap（内存交换）； |
| [Google Chrome](https://www.google.com/chrome/)              | 登录账号                                                     |
| [VS Code](https://code.visualstudio.com/)                    | 登录账号                                                     |
| [Typora](https://github.com/shuhongfan/TyporaCrack)          | 安装 [Pandoc](https://pandoc.org/installing.html)；调整偏好设置 |
| [Clash](https://github.com/clashdownload/Clash?tab=readme-ov-file) | 导入 profiles                                                |
| [Git for Windows](https://git-scm.com/downloads/win)         | 配置 SSH key；调整偏好设置                                   |
| [hugo](https://github.com/gohugoio/hugo)                     | 安装并验证 `hugo version`                                    |
| [Office Tool Plus](https://otp.landian.vip/zh-cn/#google_vignette) | 安装 Office 并完成配置                                       |



## Code Format

| 类别       | 命名规则                                                     |
| :--------- | :----------------------------------------------------------- |
| 变量/对象  | 小写字母，下划线命名法                                       |
| 常量       | 大写字母，下划线命名法                                       |
| 函数       | 小驼峰命名法                                                 |
| 类/结构体  | 大驼峰命名法                                                 |
| 类成员变量 | 小写字母，下划线命名法，`_` 结尾                             |
| 命名空间   | 小写字母，下划线命名法                                       |
| 文件       | 小写字母，连字符命名法，类文件同类名                         |
| 单行注释   | 小写英文正文描述（单独起行以说明下面一段代码逻辑；代码末尾以解释该行代码） |
| 多行注释   | 小写英文正文描述（模块/函数说明：功能，参数，返回值）        |

### [ClangFormat](https://clang.llvm.org/docs/ClangFormat.html)

```yaml
---
BasedOnStyle: LLVM  # Base style to inherit from (e.g., LLVM, Google, Mozilla, WebKit)
Language: Cpp  # Applies to C++ (can be set to C, Java, JavaScript, etc.)

# Alignment
AlignAfterOpenBracket: Align      # Align parameters after open bracket
AlignEscapedNewlines: Right       # Align escaped newlines to the right
AlignOperands: true               # Align binary operators
AlignTrailingComments: true       # Align comments that follow code

# Access modifiers (public/private/protected) indentation in classes
AccessModifierOffset: -4

# Braces and breaking
BreakBeforeBraces: Attach         # Place braces on new lines (e.g., Allman, Attach)
AlwaysBreakBeforeMultilineStrings: false
AlwaysBreakTemplateDeclarations: Yes
BreakBeforeBinaryOperators: None  # Place binary operators after line breaks
BreakBeforeTernaryOperators: true
BreakConstructorInitializers: BeforeColon
BreakInheritanceList: BeforeColon
BreakStringLiterals: true         # Allow breaking long string literals

# Short constructs
AllowShortBlocksOnASingleLine: true
AllowShortCaseLabelsOnASingleLine: false
AllowShortFunctionsOnASingleLine: Inline
AllowShortIfStatementsOnASingleLine: true
AllowShortLoopsOnASingleLine: true

# Indentation
IndentCaseLabels: true
IndentWidth: 4
TabWidth: 4
UseTab: Never                    # Can be: Never, ForIndentation, Always
ConstructorInitializerIndentWidth: 4
ContinuationIndentWidth: 4

# Column limits
ColumnLimit: 100                # Max line length
PenaltyBreakAssignment: 2
PenaltyBreakBeforeFirstCallParameter: 19
PenaltyBreakComment: 300
PenaltyBreakFirstLessLess: 120
PenaltyBreakString: 1000
PenaltyExcessCharacter: 1000000

# Includes
IncludeBlocks: Preserve         # Can be: Preserve, Merge, Regroup
IncludeCategories:
  - Regex:           '^<.*\.h>'
    Priority:        1
    SortPriority:    0
    CaseSensitive:   false
  - Regex:           '^".*\.h"'
    Priority:        2
    SortPriority:    0
    CaseSensitive:   false
SortIncludes: true              # Sort #includes
IncludeIsMainRegex: '(Test)?$'

# Spaces
SpaceAfterCStyleCast: true
SpaceAfterTemplateKeyword: true
SpaceBeforeAssignmentOperators: true
SpaceBeforeCpp11BracedList: false
SpaceBeforeCtorInitializerColon: true
SpaceBeforeInheritanceColon: true
SpaceBeforeParens: ControlStatements # Can be: Never, ControlStatements, Always
SpaceInEmptyBlock: false

# Comment formatting
CommentPragmas: '^ IWYU pragma:'   # Regex to match comment pragmas
FixNamespaceComments: true         # Add comments for closing namespaces
ReflowComments: false              # Disable automatic wrapping of long comments

# C++11 and beyond
AllowAllParametersOfDeclarationOnNextLine: false
Cpp11BracedListStyle: true
Standard: Latest                  # Set language standard (e.g., Cpp11, Cpp17, Latest)

# Namespaces
NamespaceIndentation: All         # Indent contents of namespaces
CompactNamespaces: false

# Macros and preprocessor
MacroBlockBegin: ''
MacroBlockEnd: ''
IndentPPDirectives: AfterHash     # Options: None, AfterHash, BeforeHash

# Sorting
SortUsingDeclarations: true       # Sort 'using' declarations

# Experimental
DerivePointerAlignment: false
PointerAlignment: Right            # Can be Left, Right, Middle
KeepEmptyLinesAtTheStartOfBlocks: true

# Misc
EmptyLineAfterAccessModifier: Never
EmptyLineBeforeAccessModifier: Never
...
```



## [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)

> 校验提交格式：[commitlint](https://commitlint.js.org/)
>
> 自动生成changelog：[semantic-release](https://semantic-release.gitbook.io/semantic-release)

```bash
<type>[(scope)][!]: <description>

[body]

[footer(s)]
```

- type：本次Commit的类型

  | 类型       | 含义                           |
  | ---------- | ------------------------------ |
  | !          | 重大变更（breaking change）    |
  | `feat`     | 新功能（Features）             |
  | `fix`      | 修复 Bug（Bug Fixes）          |
  | `docs`     | 仅文档修改（Documentation）    |
  | `style`    | 不影响代码运行的格式修改       |
  | `refactor` | 重构，不添加新功能或修复 Bug   |
  | `perf`     | 性能优化（Performance）        |
  | `test`     | 添加或修改测试                 |
  | `chore`    | 构建流程、工具或依赖等杂项更新 |
  | `build`    | 构建系统或外部依赖相关的改动   |
  | `ci`       | CI/CD 配置                     |
  | `revert`   | 回滚历史提交                   |

- scope：本次更改影响的模块、功能、文件夹等

- description：祈使句简明扼要本次Commit，不需要大写或句号结尾，开头可以以`[<module>] `说明具体修改模块

- body：解释本次Commit更多细节

- footer：关联 issue、标记 breaking change



## AI  coding

- **规范**：代码、注释和文档要求同步、全面、精简、无冗余，同时兼顾架构合理性与可读性。
- **修改**：在授权范围内以最小必要改动完成任务，优先遵循项目现有规范、架构和风格。改动前明确任务目标、范围和验收标准，不确定时先询问用户细节，不臆测。
- **权限**：写操作仅限当前项目及明确授权目录。原则上 Git 仅允许只读操作，提交与同步由人工完成，AI 可提供建议命令和 commit message。
- **硬编码**：代码、文档、注释等尽量不硬编码环境信息，非可迁移信息（主机、端口、路径、URL、账号等）应通过配置、环境变量或占位符管理。
- **清理**：及时清理本次产生的无用中间文件、缓存和日志；临时文件放入临时目录并清理。不得删除非本次产生或不确定的文件，删除前需确认；不提交日志、缓存和构建产物。
- **会话**：每次对话结束后，提醒执行 `/rename`便于回溯。长期任务应记录关键决策、TODO 和未完成事项，避免上下文丢失。
