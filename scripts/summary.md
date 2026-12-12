
从仓库根目录运行。

| 脚本                                     | 用途         | 运行命令                                                                   |
| ---------------------------------------- | ------------ | -------------------------------------------------------------------------- |
| [`terminal.test.mjs`](terminal.test.mjs) | 验证命令解析、引号与转义、管道和重定向、退出状态与错误流，以及文本命令、文件操作和浏览器程序的行为；用于发现终端改动造成的回归。 | `node --experimental-default-type=module --test scripts/terminal.test.mjs` |
| [`decoration.test.mjs`](decoration.test.mjs) | 验证节日规则的优先级、公历和农历边界、跨年和闰月。 | `node --experimental-default-type=module --test scripts/decoration.test.mjs` |
