import * as assert from 'node:assert/strict';
import {test} from 'node:test';
import {runAction} from './runAction.ts';

test('no event data', () => {
	assert.throws(() => runAction({}));
});

test('bad event data', () => {
	assert.throws(() =>
		runAction({
			'event-data': 'not json'
		})
	);
});

test('event data for something not a pull request', () => {
	assert.throws(() =>
		runAction({
			'event-data': JSON.stringify({action: 'not a pull request'})
		})
	);
});

test('pull request without a body', () => {
	assert.throws(() =>
		runAction({
			'event-data': JSON.stringify({pull_request: {}})
		})
	);
});

test('pull request without a description', () => {
	const output = runAction({
		'event-data': JSON.stringify({pull_request: {body: null}})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test('pull request with an empty body', () => {
	const output = runAction({
		'event-data': JSON.stringify({pull_request: {body: ''}})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test('pull request with no metadata', () => {
	const output = runAction({
		'event-data': JSON.stringify({
			pull_request: {
				body: `
		This is a pull request, but it doesn't have any release-pr metadata.
		`
			}
		})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test("pull request with a first comment that's not JSON", () => {
	const output = runAction({
		'event-data': JSON.stringify({
			pull_request: {
				body: `
		<!-- not json -->
		This is a pull request, but it doesn't have any release-pr metadata.
		`
			}
		})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test("pull request with a first comment that's not release-pr JSON", () => {
	const output = runAction({
		'event-data': JSON.stringify({
			pull_request: {
				body: `
		<!-- {"something":"else"} -->
		This is a pull request, but it doesn't have any release-pr metadata.
		`
			}
		})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test("comment JSON that's missing some fields", () => {
	const output = runAction({
		'event-data': JSON.stringify({
			pull_request: {
				body: `
		<!-- {"release-pr":{"v2":{"version":{"actual":"1","desired":"2","previous":"3"}}}} -->
		This is a pull request
		`
			}
		})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test('comment JSON with no crates', () => {
	const output = runAction({
		'event-data': JSON.stringify({
			pull_request: {
				body: `
		<!-- {"release-pr":{"v2":{"version":{"actual":"1.2.1","desired":"patch","previous":"1.2.0"},"crates":[]}}} -->
		This is a pull request
		`
			}
		})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});

test('comment JSON with no version data', () => {
	const output = runAction({
		'event-data': JSON.stringify({
			pull_request: {
				body: `
		<!-- {"release-pr":{"v2":{"crates":[{"name":"foo","path":"/foo"}]}}} -->
		This is a pull request
		`
			}
		})
	});

	assert.partialDeepStrictEqual(output, {
		'is-release': 'false'
	});
});
