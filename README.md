# Nested JSON Flattener

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Oksidasi13/nested-json-flattener-01/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Oksidasi13/nested-json-flattener-01/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the make.fun bounty
[Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce).

`main.ts` (a one-line shim into `main.mjs`, avoiding Node's type-stripping
startup cost) reads the single case in `/input` (or `MAKEFUN_INPUT_DIR`):
a JSON array of objects. It writes the flattened CSV table to `/output`
(or `MAKEFUN_OUTPUT_DIR`): nested plain objects flatten to dotted column
names, arrays stay compact JSON strings, null/missing fields are empty
cells, columns are sorted in JavaScript's default string order, and
fields are quoted only when they hold a comma, quote, LF or CR.

Method: one `JSON.parse`, then one recursive walk per row interning each
dotted column name in a `Map` and recording cells as flat
`[columnIndex, escapedCell]` pairs. After the single column sort, sparse
rows are emitted by sorting their pairs into header order and filling
gaps with comma runs; dense rows go through a reused dense array.
