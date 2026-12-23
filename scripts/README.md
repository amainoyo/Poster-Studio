运行 host 冒烟测试：node scripts/host-api-smoke.mjs（使用临时 profile，不影响正式数据；全绿输出 ALL PASS）

图层 patch 语义单测：node scripts/patch-semantics.test.mjs（全绿输出 ALL PASS；新增图层字段要补断言）

发布：node scripts/release.mjs <版本号> --prepare（备好版本号与 CHANGELOG 骨架）→ 填好 CHANGELOG → --dry-run 预演 → 去掉 --dry-run 正式发；中途只挂在打包/发布这步时用 --resume 续跑（只服务 main 线；见 ../MAINTAINING.md 与 ../AGENTS.md）
