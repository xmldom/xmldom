'use strict';

const { describe, expect, test } = require('@jest/globals');
const { DOMParser, XMLSerializer } = require('../../lib');
const { MIME_TYPE } = require('../../lib/conventions');
const { Attr } = require('../../lib/dom');

describe('Attr.prototype', () => {
	describe('constructor', () => {
		test('should throw Illegal constructor TypeError when trying to access constructor directly', () => {
			expect(() => new Attr()).toThrow(TypeError);
		});
	});

	test.each(['value', 'nodeValue', 'textContent'])('keeps the attribute in sync when setting %s', (property) => {
		const doc = new DOMParser().parseFromString('<root label="initial"/>', MIME_TYPE.XML_TEXT);
		const root = doc.documentElement;
		const attr = root.getAttributeNode('label');

		attr[property] = 'updated';

		expect(attr.value).toBe('updated');
		expect(attr.nodeValue).toBe('updated');
		expect(attr.textContent).toBe('updated');
		expect(root.getAttribute('label')).toBe('updated');
		expect(new XMLSerializer().serializeToString(doc)).toBe('<root label="updated"/>');
	});

	test('treats a null nodeValue as an empty attribute value', () => {
		const doc = new DOMParser().parseFromString('<root/>', MIME_TYPE.XML_TEXT);
		const attr = doc.createAttribute('label');
		attr.value = 'initial';

		attr.nodeValue = null;

		expect(attr.value).toBe('');
		expect(attr.nodeValue).toBe('');
	});
});
