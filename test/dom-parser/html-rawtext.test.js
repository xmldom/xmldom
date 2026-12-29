'use strict';

const { describe, expect, test } = require('@jest/globals');
const { DOMParser } = require('../../lib/dom-parser');
const { XMLSerializer } = require('../../lib');

const XHTML_NS = 'http://www.w3.org/1999/xhtml';

/**
 * HTML raw-text elements (`script`, `style`, `textarea`, `title`) must match
 * their closing tag case-insensitively, per WHATWG HTML §13.2.5.14, and a missing
 * closing tag must not back-capture prior source (GHSA-6mj3-qw4j-hgrw).
 */
describe('HTML raw-text close-tag matching', () => {
	const parseHTML = (src) => new DOMParser().parseFromString(src, 'text/html');
	const serialize = (node) => new XMLSerializer().serializeToString(node);

	describe.each(['script', 'style', 'textarea', 'title'])('<%s>', (tag) => {
		test('an exact-case closing tag is unchanged', () => {
			const doc = parseHTML('<' + tag + '>a</' + tag + '>');
			expect(serialize(doc)).toStrictEqual('<' + tag + ' xmlns="' + XHTML_NS + '">a</' + tag + '>');
		});

		test('a case-mismatched closing tag closes the element with the bounded raw text', () => {
			const doc = parseHTML('<' + tag + '>a</' + tag.toUpperCase() + '>');
			const els = doc.getElementsByTagName(tag);
			expect(els.length).toBe(1);
			expect(els[0].textContent).toStrictEqual('a');
		});
	});

	test('a missing closing tag does not back-capture prior markup', () => {
		const doc = parseHTML('<div>before<script>tail');
		const script = doc.getElementsByTagName('script')[0];
		expect(script.textContent).not.toContain('before');
		expect(script.textContent).not.toContain('<div>');
	});
});

describe('HTML raw-text end-tag forms', () => {
	const parseHTML = (src) => new DOMParser().parseFromString(src, 'text/html');

	test.each(['</script >', '</script/>', '</script\t>', '</script x="1">'])(
		'a script closed by the non-bare end tag %s does not swallow following markup when a later bare closing tag exists',
		(close) => {
			const doc = parseHTML(
				'<html><body><script>var a=1;' + close + '<img src="x"/><script>var b=2;</script></body></html>'
			);
			expect(doc.getElementsByTagName('img').length).toBe(1);
			expect(doc.getElementsByTagName('script').length).toBe(2);
			expect(doc.getElementsByTagName('script')[0].textContent).toStrictEqual('var a=1;');
		}
	);

	test('a style closed by a trailing-space end tag does not swallow following markup', () => {
		const doc = parseHTML(
			'<html><body><style>a{}</style ><img src="x"/><style>b{}</style></body></html>'
		);
		expect(doc.getElementsByTagName('img').length).toBe(1);
		expect(doc.getElementsByTagName('style').length).toBe(2);
		expect(doc.getElementsByTagName('style')[0].textContent).toStrictEqual('a{}');
	});

	test('a longer tag name is not a closing tag for a raw-text element', () => {
		const doc = parseHTML('<html><body><script>var a=1;</scriptx><img src="x"/></script></body></html>');
		expect(doc.getElementsByTagName('script')[0].textContent).toContain('</scriptx>');
	});
});
