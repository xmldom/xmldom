'use strict';

const { describe, expect, test } = require('@jest/globals');

const { DOMParser, MIME_TYPE, ParseError } = require('../../lib');

describe('DOMParser element limits', () => {
	test('counts the root and self-closing elements, but not attributes or other nodes', () => {
		const parser = new DOMParser({ maxElements: 2, onError: () => {} });
		const xml = '<r a="1">text<!-- comment --><?pi data?><child/><![CDATA[text]]></r>';
		expect(parser.parseFromString(xml, MIME_TYPE.XML_APPLICATION).toString()).toBe(xml);
		expect(() => parser.parseFromString('<r><a/><b/></r>', MIME_TYPE.XML_APPLICATION)).toThrow(ParseError);
		// Neither successful nor failed parses consume the next document's allowance.
		expect(parser.parseFromString('<r><a/></r>', MIME_TYPE.XML_APPLICATION).toString()).toBe('<r><a/></r>');
	});

	test('limits depth independently of the number of siblings', () => {
		const parser = new DOMParser({ maxElementDepth: 2, locator: false, onError: () => {} });
		const xml = '<r xmlns="urn:test"><a/><b></b><c/></r>';
		expect(parser.parseFromString(xml, MIME_TYPE.XML_APPLICATION).documentElement.childNodes.length).toBe(3);
		expect(() => parser.parseFromString('<r><a><b/></a></r>', MIME_TYPE.XML_APPLICATION)).toThrow(ParseError);
	});

	test('reports the first excess element before attaching it to the DOM', () => {
		const errors = [];
		const parser = new DOMParser({
			maxElementDepth: 1,
			onError(level, message, context) {
				const children = context.currentElement.getElementsByTagName('a');
				errors.push([level, message, context.locator.lineNumber, children.length]);
			},
		});
		expect(() => parser.parseFromString('<r>\n<a/></r>', MIME_TYPE.XML_APPLICATION)).toThrow(ParseError);
		expect(errors).toEqual([['fatalError', 'Maximum element depth exceeded: 1', 2, 0]]);
	});

	test('HTML void elements count as elements without increasing sibling depth', () => {
		const parser = new DOMParser({ maxElementDepth: 2, maxElements: 3, onError: () => {} });
		const html = '<div><br><hr></div>';
		expect(parser.parseFromString(html, MIME_TYPE.HTML).documentElement.childNodes.length).toBe(2);
		expect(() => parser.parseFromString('<div><br><hr><br></div>', MIME_TYPE.HTML)).toThrow('Maximum element count');
		expect(() => parser.parseFromString('<div><p><br></p></div>', MIME_TYPE.HTML)).toThrow('Maximum element depth');
	});

	test('requires positive safe integers for explicit limits', () => {
		for (const value of [0, -1, 1.5, NaN, Infinity, 2 ** 53, '2', null, true]) {
			expect(() => new DOMParser({ maxElementDepth: value })).toThrow(TypeError);
			expect(() => new DOMParser({ maxElements: value })).toThrow(TypeError);
		}
	});
});
