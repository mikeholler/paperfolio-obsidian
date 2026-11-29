// 驗證畫線顏色標籤用顏色名稱(#kobo/yellow),不是數字(#kobo/color-0)。
//
//   npx tsx test/color-tag-check.ts

import { buildKoboBlock, colorTag } from "../src/format";
import { setLang } from "../src/i18n";
import { DEFAULT_SETTINGS } from "../src/settings";

let bad = 0;
const check = (label: string, ok: boolean, detail = "") => {
	console.log(`  ${ok ? "✓" : "✗"} ${label}${detail ? "  " + detail : ""}`);
	if (!ok) bad++;
};
const eq = (label: string, got: string, want: string) =>
	check(label, got === want, got === want ? "" : `got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

setLang("en");

console.log("\n== colorTag ==");
eq("0 -> yellow", colorTag(0), "#kobo/yellow");
eq("1 -> red", colorTag(1), "#kobo/red");
eq("2 -> blue", colorTag(2), "#kobo/blue");
eq("3 -> green", colorTag(3), "#kobo/green");
eq("unknown number falls back", colorTag(7), "#kobo/color-7");
eq("null -> no tag", colorTag(null), "");

console.log("\n== rendered block ==");
const mk = (color: number | null): any => ({
	bookmarkId: "a" + color,
	volumeId: "v",
	contentId: "c",
	type: "highlight",
	text: "some text",
	annotation: "",
	color,
	dateCreated: "2026-01-01",
	dateModified: "",
	containerPath: "span#kobo.2.1",
	startOffset: 0,
	chapterProgress: 0.1,
	chapterTitle: "Ch 1",
	chapterIndex: 0,
});
const book: any = { volumeId: "v", title: "T", author: "A", isbn: "1", bookmarks: [mk(2), mk(0)] };

for (const style of ["callout", "bullet", "blockquote"] as const) {
	const on = buildKoboBlock(book, { ...DEFAULT_SETTINGS, highlightStyle: style, colorAsTag: true });
	check(`${style}: has #kobo/blue and #kobo/yellow`, on.includes("#kobo/blue") && on.includes("#kobo/yellow"));
	check(`${style}: no numeric tag`, !/#kobo\/color-\d/.test(on));
	const off = buildKoboBlock(book, { ...DEFAULT_SETTINGS, highlightStyle: style, colorAsTag: false });
	check(`${style}: no tags when setting is off`, !off.includes("#kobo/"));
}

if (bad) {
	console.log(`\n${bad} check(s) failed`);
	process.exit(1);
}
console.log("\nall good");
