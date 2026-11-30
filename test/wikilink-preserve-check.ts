// Hand-added [[wikilinks]] inside the KOBO block must survive a sync.
//
//   npx tsx test/wikilink-preserve-check.ts

import { buildKoboBlock, mergeIntoExisting, newFileContent, stripWikilinks } from "../src/format";
import { DEFAULT_SETTINGS } from "../src/settings";
import { setLang } from "../src/i18n";

let bad = 0;
const check = (label: string, ok: boolean, detail = "") => {
	console.log(`  ${ok ? "✓" : "✗"} ${label}${detail ? "  " + detail : ""}`);
	if (!ok) bad++;
};

const bm = (id: string, text: string, chapter: string, annotation = "") => ({
	bookmarkId: id, volumeId: "v", contentId: "c", type: "highlight",
	text, annotation, color: null,
	dateCreated: "2025-07-17", dateModified: "", containerPath: "",
	startOffset: 0, chapterProgress: 0, chapterTitle: chapter, chapterIndex: 0,
});
const book = (bookmarks: any[]): any => ({
	volumeId: "v", title: "High Conflict", author: "Amanda Ripley", isbn: "1", bookmarks,
});
const s = { ...DEFAULT_SETTINGS };

setLang("en");

const a = bm("a", "In that sense, hatred is different from anger", "Chapter 3: The Fire Starters");
const b = bm("b", "Each homicide costs the city of Chicago about $1.5 million.", "Chapter 3: The Fire Starters");
const c = bm("c", "Conflict entrepreneurs encourage people", "Chapter 4: Buying Time", "see Hedges");

const original = newFileContent(book([a, b, c]), buildKoboBlock(book([a, b, c]), s));
const edited = original
	.replace("hatred is different from anger", "[[hatred]] is different from [[Anger|anger]]")
	.replace("city of Chicago", "city of [[Chicago]]")
	.replace("see Hedges", "see [[Chris Hedges|Hedges]]");

console.log("stripWikilinks");
check("[[x]] → x", stripWikilinks("a [[b]] c") === "a b c");
check("[[x|y]] → y", stripWikilinks("a [[b|c]] d") === "a c d");

console.log("\nsync with no changes on the Kobo");
const same = mergeIntoExisting(edited, buildKoboBlock(book([a, b, c]), s));
check("links in a quote kept", same.includes("> In that sense, [[hatred]] is different from [[Anger|anger]]"));
check("link next to $ kept", same.includes("city of [[Chicago]] about $1.5 million."));
check("link in an annotation kept", same.includes("[[Chris Hedges|Hedges]]"));
check("chapter table still generated", same.includes("[[#Chapter 3  The Fire Starters\\|Chapter 3: The Fire Starters]]"));
check("nothing else changed", same === edited);

console.log("\nnew highlight added on the Kobo");
const d = bm("d", "A brand new highlight", "Chapter 3: The Fire Starters");
const grown = mergeIntoExisting(edited, buildKoboBlock(book([d, a, b, c]), s));
check("new highlight appears", grown.includes("> A brand new highlight"));
check("old links still kept", grown.includes("[[hatred]]") && grown.includes("[[Chicago]]"));

console.log("\nhighlight text changed on the Kobo");
const a2 = { ...a, text: "In that sense, hatred is very different from anger" };
const changed = mergeIntoExisting(edited, buildKoboBlock(book([a2, b, c]), s));
check("changed quote takes the new plain text", changed.includes("> In that sense, hatred is very different from anger"));
check("stale linked version is gone", !changed.includes("[[hatred]]"));
check("other links still kept", changed.includes("[[Chicago]]"));

console.log("\nduplicate lines");
const dupA = bm("x", "Same words", "");
const dupB = bm("y", "Same words", "");
const dupFile = newFileContent(book([dupA, dupB]), buildKoboBlock(book([dupA, dupB]), s))
	.replace("> Same words", "> [[Same]] words");
const dupMerged = mergeIntoExisting(dupFile, buildKoboBlock(book([dupA, dupB]), s));
check("one linked copy stays linked, the other stays plain",
	(dupMerged.match(/> \[\[Same\]\] words/g) ?? []).length === 1 &&
	(dupMerged.match(/> Same words/g) ?? []).length === 1);

console.log(bad ? `\n${bad} failed` : "\nall passed");
process.exit(bad ? 1 : 0);
