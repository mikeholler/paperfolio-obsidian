// 驗證兩件事:
//   1. 檔名:書名裡的 ":" 變成 "--"(不是全形空格),其他不合法字元照舊
//   2. frontmatter:title / author / isbn 含 YAML 特殊字元時整個值被雙引號包起來
//
//   npx tsx test/yaml-filename-check.ts

import {
	bookFilename,
	newFileContent,
	sanitizeFilename,
	yamlValue,
} from "../src/format";
import { setLang } from "../src/i18n";

let bad = 0;
const check = (label: string, ok: boolean, detail = "") => {
	console.log(`  ${ok ? "✓" : "✗"} ${label}${detail ? "  " + detail : ""}`);
	if (!ok) bad++;
};
const eq = (label: string, got: string, want: string) =>
	check(label, got === want, got === want ? "" : `got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

setLang("en");

console.log("\n== filename ==");
eq(
	"colon -> --",
	sanitizeFilename("High Conflict: Why We Get Trapped and How We Get Out"),
	"High Conflict -- Why We Get Trapped and How We Get Out"
);
eq("no colon unchanged", sanitizeFilename("Atomic Habits"), "Atomic Habits");
eq("other illegal chars still become full-width space", sanitizeFilename("a/b?c"), "a　b　c");
eq("colon and other illegal chars together", sanitizeFilename("A: B/C"), "A -- B　C");
eq("colon without spaces", sanitizeFilename("Re:Zero"), "Re--Zero");
eq("space before colon is collapsed", sanitizeFilename("A : B"), "A -- B");
eq("trailing colon", sanitizeFilename("Why:"), "Why--");
eq(
	"bookFilename (title)",
	bookFilename({ title: "High Conflict: Why", author: "X" } as any, "title"),
	"High Conflict -- Why.md"
);
eq(
	"bookFilename (title_author)",
	bookFilename({ title: "High Conflict: Why", author: "Amanda Ripley" } as any, "title_author"),
	"High Conflict -- Why - Amanda Ripley.md"
);

console.log("\n== yamlValue ==");
eq("plain title untouched", yamlValue("Atomic Habits"), "Atomic Habits");
eq("plain author untouched", yamlValue("Amanda Ripley"), "Amanda Ripley");
eq("isbn digits untouched", yamlValue("9781982128562"), "9781982128562");
eq("empty untouched", yamlValue(""), "");
eq("colon+space quoted", yamlValue("High Conflict: Why"), '"High Conflict: Why"');
eq("trailing colon quoted", yamlValue("Why:"), '"Why:"');
eq("colon without space left alone", yamlValue("Re:Zero"), "Re:Zero");
eq("space-hash quoted", yamlValue("Chapter #1"), '"Chapter #1"');
eq("hash inside word left alone", yamlValue("C#"), "C#");
eq("leading indicator quoted", yamlValue("[Draft] Notes"), '"[Draft] Notes"');
eq("leading quote quoted+escaped", yamlValue('"Hi" he said'), '"\\"Hi\\" he said"');
eq("backslash escaped", yamlValue("a: b\\c"), '"a: b\\\\c"');
eq("leading space quoted", yamlValue(" x"), '" x"');
eq("newline escaped", yamlValue("a\nb"), '"a\\nb"');
eq("reserved word quoted", yamlValue("Yes"), '"Yes"');
eq("reserved word only when whole value", yamlValue("Yes Man"), "Yes Man");

console.log("\n== newFileContent frontmatter ==");
const book: any = {
	volumeId: "v",
	title: "High Conflict: Why We Get Trapped and How We Get Out",
	author: "Amanda Ripley",
	isbn: "9781982128562",
	bookmarks: [],
};
const fm = newFileContent(book, "BLOCK").split("\n");
check(
	"title line is quoted",
	fm.includes('title: "High Conflict: Why We Get Trapped and How We Get Out"')
);
check("authors line unchanged", fm.includes("authors: Amanda Ripley"));
check("no old author key", !fm.some((l: string) => l.startsWith("author:")));
check("categories is [[Works]] and [[Clippings]]", fm.join("\n").includes('categories:\n  - "[[Works]]"\n  - "[[Clippings]]"'));
check("type is book", fm.includes("type: book"));
check("isbn line unchanged", fm.includes("isbn: 9781982128562"));
check("H1 heading still has the raw title", fm.includes("# High Conflict: Why We Get Trapped and How We Get Out"));

setLang("zh-TW");
const zh = newFileContent({ ...book, title: "人生4千個禮拜" }, "BLOCK").split("\n");
check("zh-TW title (《》) stays plain", zh.includes("title: 《人生4千個禮拜》"));

if (bad) {
	console.log(`\n${bad} check(s) failed`);
	process.exit(1);
}
console.log("\nall good");
