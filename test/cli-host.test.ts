import { afterEach, expect, it, vi } from "vitest";

import { loadLocaleIDs } from "../src/cli/loadLocaleIDs";
import { loadModels } from "../src/cli/loadModels";

const mockFetch = (body: unknown) => {
	const fetch = vi.fn(async () => Response.json(body));
	vi.stubGlobal("fetch", fetch);

	return fetch;
};

const requestedURLs = (fetch: ReturnType<typeof mockFetch>) => {
	return fetch.mock.calls.map((args: unknown[]) => String(args[0]));
};

afterEach(() => {
	vi.unstubAllGlobals();
});

it.each([
	[undefined, "https://customtypes.prismic.io/"],
	["eu.prismic.io", "https://customtypes.eu.prismic.io/"],
	["wroom.io", "https://customtypes.wroom.io/"],
	["wroom.test", "http://customtypes.wroom.test/"],
	["localhost:8080", "http://customtypes.localhost:8080/"],
])("fetches models from the Custom Types API of host %s", async (host, baseURL) => {
	const fetch = mockFetch([]);

	await loadModels({
		repositoryName: "my-repo",
		host,
		customTypesAPIToken: "token",
		fetchFromRepository: true,
	});

	expect(requestedURLs(fetch).sort()).toStrictEqual([`${baseURL}customtypes`, `${baseURL}slices`]);
});

it.each([
	[undefined, "https://my-repo.cdn.prismic.io/api/v2?access_token=token"],
	["wroom.io", "https://my-repo.cdn.wroom.io/api/v2?access_token=token"],
])("fetches locales from the Document API of host %s", async (host, endpoint) => {
	const fetch = mockFetch({
		refs: [{ id: "master", ref: "ref", label: "Master", isMasterRef: true }],
		languages: [{ id: "en-us", name: "English" }],
	});

	const localeIDs = await loadLocaleIDs({
		repositoryName: "my-repo",
		host,
		accessToken: "token",
		fetchFromRepository: true,
	});

	expect(localeIDs).toStrictEqual(["en-us"]);
	expect(requestedURLs(fetch)).toStrictEqual([endpoint]);
});
